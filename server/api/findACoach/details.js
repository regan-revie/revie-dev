/**
 * What Find a coach needs that its one listings query cannot give: when each session is next free,
 * and how each coach has been rated.
 *
 * Why a separate server call at all. A session card says "Next available: Tue 1 Dec" and a coach's
 * card picks her "best fit" by the soonest free time, which means looking at every session a coach
 * has in the chosen category, not just one. The booking panel's own availability call costs a
 * Sharetribe `listings/show` plus a `timeslots/query` per session (about 3 credits) and two Nylas
 * calls, so asking it once per session from the browser would turn one page view into dozens of
 * billable calls. This asks once for the whole page and remembers the answers:
 *
 *   - Which sessions exist and how they are set up (calendar configuration, working hours, notice,
 *     timezone) comes from ONE "all published listings" query, reused for ten minutes and shared by
 *     every visitor (5 credits per ten minutes at most, however many people look).
 *   - The next free time of a session comes from Nylas alone (no Sharetribe credits), per session,
 *     remembered for ten minutes, at most four requests at once.
 *   - A coach's ratings come from one `reviews/query` (2 credits), remembered for an hour.
 *
 * Deliberately NOT applied here: the "times Sharetribe holds" filter the booking panel uses. It would
 * cost a `timeslots/query` per session. The date shown is therefore "the coach's calendar says free";
 * the session page, which does apply it, is the authority when someone goes to book.
 *
 * Nothing here is private: availability dates and public reviews are what a visitor can already see
 * on the session and profile pages. Ids from the browser are only used to look things up in our own
 * snapshot, never to reach Sharetribe or Nylas directly.
 */

const sharetribeSdk = require('sharetribe-flex-sdk');
const { getSdk } = require('../../api-util/sdk');
const { getIntegrationSdk } = require('../nylas/integration');
const { isConfigured } = require('../nylas/config');
const {
  createSession,
  fetchAvailability,
  filterSlotsByNotice,
  filterSlotsByOpenHours,
} = require('../nylas/availability');
const { configurationIdFor, defaultLength } = require('../nylas/bookingConfig');
const { createSharedListingsFetcher } = require('../../jobs/publishedListings');

const SNAPSHOT_TTL_MS = 10 * 60 * 1000;
const NEXT_TTL_MS = 10 * 60 * 1000;
const RATINGS_TTL_MS = 60 * 60 * 1000;
// The warm-up job reuses a listings answer this old (it is longer than the 2 minutes between the
// job loops' own queries, so it nearly always finds one).
const WARM_REUSES_LISTINGS_MS = 3 * 60 * 1000;
const WINDOW_DAYS = 30;
const CONCURRENCY = 4;
const MAX_IDS = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `a,b,c` from a query string as a list of valid, distinct ids (at most MAX_IDS). */
const parseIds = raw =>
  Array.from(
    new Set(
      String(raw || '')
        .split(',')
        .map(s => s.trim())
        .filter(s => UUID.test(s))
    )
  ).slice(0, MAX_IDS);

/**
 * A tiny remember-for-a-while map that also shares one request between callers asking at once.
 * `memo.refresh(key, load, olderThanMs)` is for the warm-up job: it loads a new answer when the
 * remembered one is older than `olderThanMs` (or missing) and swaps it in only once it has arrived,
 * so a visitor who comes meanwhile still gets the old answer at once instead of waiting.
 */
const createMemo = ({ ttlMs, now }) => {
  const entries = new Map(); // key -> { at, promise }
  const memo = (key, load) => {
    const hit = entries.get(key);
    if (hit && now() - hit.at < ttlMs) return hit.promise;
    const entry = { at: now(), promise: null };
    entry.promise = Promise.resolve()
      .then(load)
      .catch(error => {
        // A failure is not remembered: the next visitor tries again.
        if (entries.get(key) === entry) entries.delete(key);
        throw error;
      });
    entries.set(key, entry);
    return entry.promise;
  };
  memo.refresh = async (key, load, olderThanMs) => {
    const hit = entries.get(key);
    if (hit && now() - hit.at < olderThanMs) return false;
    const at = now();
    const value = await load();
    entries.set(key, { at, promise: Promise.resolve(value) });
    return true;
  };
  return memo;
};

/** Run `task` over `items`, at most `limit` at a time. Results keep the order of `items`. */
const mapLimited = async (items, limit, task) => {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      // eslint-disable-next-line no-await-in-loop
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};

/**
 * When a session is next free, in epoch milliseconds, or null (no calendar set up, nothing free in
 * the next WINDOW_DAYS days, or Nylas could not be reached: a missing date is left out, never wrong).
 * Applies the coach's notice period and working hours, as the booking panel does.
 */
const nextFreeStart = async (listing, nowMs, deps, { throwOnError = false } = {}) => {
  const publicData = listing.attributes?.publicData || {};
  if (publicData.calendarBookingEnabled !== true) return null;
  const configurationId = configurationIdFor(publicData, defaultLength(publicData));
  if (!configurationId) return null;

  try {
    const sessionId = await deps.createSession(configurationId);
    const from = new Date(nowMs);
    const to = new Date(nowMs + WINDOW_DAYS * 86400000);
    const raw = await deps.fetchAvailability({ from, to, sessionId });
    const timeZone = listing.attributes?.availabilityPlan?.timezone;
    const inHours = deps.filterSlotsByOpenHours(raw, publicData.nylasOpenHours, timeZone);
    const offered = deps.filterSlotsByNotice(
      inHours,
      publicData.nylasMinBookingNoticeMinutes,
      Math.floor(nowMs / 1000)
    );
    const starts = offered.map(slot => Number(slot.start_time) * 1000).filter(Number.isFinite);
    return starts.length > 0 ? Math.min(...starts) : null;
  } catch (e) {
    // The warm-up job would rather keep yesterday's date than replace it with "nothing free".
    if (throwOnError) throw e;
    console.error(`[find-a-coach] next free time failed: ${e.message}`); // eslint-disable-line no-console
    return null;
  }
};

/**
 * @param {object} [overrides] everything the service touches, for tests
 * @returns {{ details: Function }}
 */
const createDetailsService = (overrides = {}) => {
  const now = overrides.now || Date.now;
  const deps = {
    createSession,
    fetchAvailability,
    filterSlotsByNotice,
    filterSlotsByOpenHours,
    ...overrides.nylas,
  };
  const getByCoach =
    overrides.getListingsByCoach ||
    createSharedListingsFetcher({
      maxAgeMs: SNAPSHOT_TTL_MS,
      now,
    });
  const getIntegration = overrides.getIntegrationSdk || getIntegrationSdk;
  const queryRatings = overrides.queryRatings;
  // Public reviews need no login, but the Integration API has no reviews endpoint, so the warm-up
  // job reads them as an anonymous visitor would: a Marketplace SDK with a token kept in memory.
  let anonymousSdk = null;
  const getAnonymousSdk =
    overrides.getAnonymousSdk ||
    (() => {
      if (!anonymousSdk) {
        anonymousSdk = getSdk(null, null, sharetribeSdk.tokenStore.memoryStore());
      }
      return anonymousSdk;
    });
  const nextMemo = createMemo({ ttlMs: NEXT_TTL_MS, now });
  const ratingsMemo = createMemo({ ttlMs: RATINGS_TTL_MS, now });

  /**
   * @param {object} params
   * @param {string[]} params.sessionIds
   * @param {string[]} params.coachIds
   * @param {object} params.visitorSdk the visitor's own Marketplace SDK (for public reviews)
   * @returns {Promise<{nextAvailable: object, ratings: object}>}
   */
  const details = async ({ sessionIds, coachIds, visitorSdk }) => {
    const integrationSdk = getIntegration();
    if (!integrationSdk) throw Object.assign(new Error('not configured'), { status: 503 });

    const byCoach = await getByCoach(integrationSdk);
    const listingsById = new Map();
    byCoach.forEach(({ listings }) =>
      listings.forEach(listing => listingsById.set(listing.id.uuid, listing))
    );

    const sessions = sessionIds.map(id => listingsById.get(id)).filter(Boolean);
    const coaches = coachIds.filter(id => byCoach.has(id));
    const nowMs = now();

    const [nextStarts, ratingLists] = await Promise.all([
      mapLimited(sessions, CONCURRENCY, listing =>
        nextMemo(listing.id.uuid, () => nextFreeStart(listing, nowMs, deps))
      ),
      Promise.all(
        coaches.map(id => ratingsMemo(id, () => queryRatings(visitorSdk, id)).catch(() => null))
      ),
    ]);

    const nextAvailable = {};
    sessions.forEach((listing, i) => {
      nextAvailable[listing.id.uuid] = nextStarts[i];
    });
    const ratings = {};
    coaches.forEach((id, i) => {
      if (ratingLists[i]) ratings[id] = ratingLists[i];
    });
    return { nextAvailable, ratings };
  };

  /**
   * The job that keeps the answers warm (server/jobs/index.js, every `everyMs`, while the background
   * jobs are on): so a visitor never waits for Nylas. Each run
   *   - takes the published listings from the job loops' own shared query (`getListingsByCoach`, which
   *     the reconcile, traits and slugs loops already run every two minutes, so this usually costs no
   *     Sharetribe credit of its own) and hands them to the page's snapshot;
   *   - asks Nylas again for every bookable session whose remembered answer would be gone before the
   *     next run (2 Nylas calls per session, 4 sessions at a time, no Sharetribe credit);
   *   - re-reads a coach's ratings (as an anonymous visitor: the Integration API has no reviews
   *     endpoint) only when the hour's memory is about to run out (2 credits per coach per hour,
   *     not per run).
   * A session or coach that fails keeps its old answer, and the run goes on.
   */
  const warm = async ({ getListingsByCoach: sharedListings, everyMs }) => {
    const integrationSdk = getIntegration();
    if (!integrationSdk) return { skipped: true };
    const nowMs = now();

    // Three minutes is longer than the two between the loops' own queries, so one of theirs is reused.
    const byCoach = await sharedListings(integrationSdk, { maxAgeMs: WARM_REUSES_LISTINGS_MS });
    if (typeof getByCoach.prime === 'function') getByCoach.prime(byCoach);

    const sessions = [];
    const coachIds = [];
    byCoach.forEach(({ listings }, id) => {
      const open = listings.filter(l => l.attributes?.publicData?.calendarBookingEnabled === true);
      if (open.length > 0) {
        coachIds.push(id);
        sessions.push(...open);
      }
    });

    const expiresBeforeNextRun = ttlMs => Math.max(0, ttlMs - everyMs);
    const nextRefreshed = await mapLimited(sessions, CONCURRENCY, listing =>
      nextMemo
        .refresh(
          listing.id.uuid,
          () => nextFreeStart(listing, nowMs, deps, { throwOnError: true }),
          expiresBeforeNextRun(NEXT_TTL_MS)
        )
        .catch(() => 'failed')
    );
    let ratingsRefreshed = [];
    if (queryRatings) {
      ratingsRefreshed = await mapLimited(coachIds, CONCURRENCY, id =>
        ratingsMemo
          .refresh(
            id,
            () => queryRatings(getAnonymousSdk(), id),
            expiresBeforeNextRun(RATINGS_TTL_MS)
          )
          // A private marketplace (Dev) refuses an anonymous reader; visitors' own reads still work.
          .catch(() => 'failed')
      );
    }
    return {
      sessions: sessions.length,
      coaches: coachIds.length,
      nextRefreshed: nextRefreshed.filter(r => r === true).length,
      ratingsRefreshed: ratingsRefreshed.filter(r => r === true).length,
      failed: [...nextRefreshed, ...ratingsRefreshed].filter(r => r === 'failed').length,
    };
  };

  return { details, warm };
};

/** The ratings clients gave a coach, as a list of numbers (only clients' reviews of her). */
const queryRatingsWithSdk = async (sdk, userId) => {
  const response = await sdk.reviews.query({
    subject_id: userId,
    state: 'public',
    'fields.review': ['rating', 'type'],
  });
  return (response.data.data || [])
    .filter(r => r.attributes?.type === 'ofProvider')
    .map(r => Number(r.attributes.rating))
    .filter(Number.isFinite);
};

const service = createDetailsService({ queryRatings: queryRatingsWithSdk });

/** For server/jobs/index.js: refresh what visitors will ask for before their memory runs out. */
const warmFindACoachDetails = options => service.warm(options);

/** GET /api/find-a-coach/details?sessions=id,id&coaches=id,id */
const detailsEndpoint = async (req, res) => {
  if (!isConfigured()) {
    res.status(503).json({ error: 'Not configured' });
    return;
  }
  const sessionIds = parseIds(req.query?.sessions);
  const coachIds = parseIds(req.query?.coaches);
  if (sessionIds.length === 0 && coachIds.length === 0) {
    res.status(200).json({ nextAvailable: {}, ratings: {} });
    return;
  }
  try {
    const result = await service.details({
      sessionIds,
      coachIds,
      visitorSdk: getSdk(req, res),
    });
    res.status(200).json(result);
  } catch (e) {
    console.error(`[find-a-coach] details failed: ${e.message}`); // eslint-disable-line no-console
    res.status(e.status || 502).json({ error: 'Could not load details' });
  }
};

module.exports = detailsEndpoint;
module.exports.createDetailsService = createDetailsService;
module.exports.parseIds = parseIds;
module.exports.warmFindACoachDetails = warmFindACoachDetails;
module.exports.nextFreeStart = nextFreeStart;
module.exports.queryRatingsWithSdk = queryRatingsWithSdk;
module.exports.NEXT_TTL_MS = NEXT_TTL_MS;
module.exports.RATINGS_TTL_MS = RATINGS_TTL_MS;
