import { bookableSessions } from '../ProfilePage/CoachProfile/profileHelpers';
import { cardPrice } from '../../components/SessionCard/SessionCard';

/**
 * The decisions Find a coach makes, kept apart from the markup so they can be tested: what the
 * address (URL) says, which coaches a choice gives, which session is "your best fit", which chips are
 * greyed. Everything here is pure: sessions in, answers out.
 *
 * Vocabulary
 *   goals       the categories the client wants to work on, any number (Console category ids, e.g.
 *               `career`), or just `['any']` for "Not sure yet"
 *   experience  lived-experience tags the client would like in a coach (listing `identity` keys)
 *   session     a published listing open for calendar booking
 *   coach       a session's author; a card is one coach with her matching sessions
 *
 * The design: docs/design/find-a-coach/ (CoachFirst and friends).
 */

// ---------------------------------------------------------------------------------------------
// What the chips offer

export const GOAL_ANY = 'any'; // "Not sure yet": everyone (never together with a real goal)
export const GOAL_PARAM = 'goal';
export const WITH_PARAM = 'with';
export const AVAILABLE_PARAM = 'available';
export const LANGUAGE_PARAM = 'language';
export const WHERE_PARAM = 'where';
export const STYLE_PARAM = 'style';
export const MIN_PARAM = 'min';
export const MAX_PARAM = 'max';

/**
 * The goals the client picks from, in the design's order: the client's own words for each Console
 * category id (`messageKey` holds the chip text, `phraseKey` the end of the headline "ready to help
 * you ...", `nounKey` the word in "we don't have ___ coaches with that experience yet"). Coaches keep
 * seeing Console's own category labels; these words are for the client's side of the page only.
 */
export const GOALS = [
  { id: 'career', key: 'career' },
  { id: 'wlb', key: 'balance' },
  { id: 'confidence', key: 'confidence' },
  { id: 'purpose', key: 'purpose' },
  { id: 'entrepreneurship', key: 'ownThing' },
  { id: 'finance', key: 'money' },
  { id: 'relationships', key: 'relationships' },
  { id: 'parenthood', key: 'parent' },
  { id: 'neurodivergence', key: 'brain' },
  { id: 'nutrition', key: 'health' },
  { id: 'personal_style', key: 'style' },
];
export const GOAL_IDS = [GOAL_ANY, ...GOALS.map(g => g.id)];

/** The real goals picked (without "Not sure yet"). */
export const pickedGoals = filters => (filters.goals || []).filter(id => id !== GOAL_ANY);

/**
 * A goal chip tapped. Goals are pick-any, like the lived-experience chips: tapping toggles it.
 * "Not sure yet" clears every goal and is never on together with one: tapping it turns it on (or
 * off, when it is already on), and tapping a real goal while it is on replaces it.
 */
export const toggleGoal = (goals, id) => {
  if (id === GOAL_ANY) return goals.includes(GOAL_ANY) ? [] : [GOAL_ANY];
  return toggled(goals.filter(g => g !== GOAL_ANY), id);
};

/**
 * The lived-experience chips, in the design's order: the listing `identity` keys (the coach's profile
 * answers copied onto each session, see server/api/coachTraits/). Their labels are Console's own, so
 * a renamed option follows Console. Other `identity` options (introvert, burnout, ...) are not offered
 * as chips, as in the design.
 */
export const EXPERIENCE_KEYS = [
  'parent',
  'single-parent',
  'adhd',
  'neurdivergent', // sic: the key is spelled this way in Console and on every listing
  'first-gen',
  'caregiver',
  'queer',
  'chronically-ill',
  'perimenopause',
  'disabled',
];

/** Sessions that may appear: published, open for calendar booking, written by a known coach. */
export const findableSessions = listings =>
  bookableSessions(listings).filter(l => !!l.author?.id?.uuid);

// ---------------------------------------------------------------------------------------------
// The address: every choice lives in the URL so a link can be shared

const csv = value =>
  String(value || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

const dollars = value => {
  const n = Number(value);
  return value !== null && value !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

/**
 * What a URL's query string asks for. Anything unknown or malformed is ignored, so a mangled link
 * still opens the page.
 *
 * `goal` takes one or more categories (`?goal=career,wlb`); a link with a single one (`?goal=career`,
 * the old pick-one links) is the same thing. `goal=any` is "Not sure yet", and is dropped when real
 * goals come with it.
 *
 * @param {string} search e.g. `?goal=career,wlb&with=adhd,caregiver&available=week`
 */
export const parseFilters = search => {
  const params = new URLSearchParams(search || '');
  const asked = [...new Set(csv(params.get(GOAL_PARAM)).filter(g => GOAL_IDS.includes(g)))];
  const real = asked.filter(g => g !== GOAL_ANY);
  const min = dollars(params.get(MIN_PARAM));
  const max = dollars(params.get(MAX_PARAM));
  return {
    goals: real.length > 0 ? real : asked.includes(GOAL_ANY) ? [GOAL_ANY] : [],
    experience: csv(params.get(WITH_PARAM)).filter(k => EXPERIENCE_KEYS.includes(k)),
    availableThisWeek: params.get(AVAILABLE_PARAM) === 'week',
    languages: csv(params.get(LANGUAGE_PARAM)),
    places: csv(params.get(WHERE_PARAM)),
    styles: csv(params.get(STYLE_PARAM)),
    minPrice: min,
    maxPrice: max,
  };
};

/** The query string for a set of filters ("" when nothing is chosen), in a fixed order. */
export const filtersToSearch = filters => {
  const params = new URLSearchParams();
  const put = (name, value) => value && params.set(name, value);
  put(GOAL_PARAM, (filters.goals || []).join(','));
  put(WITH_PARAM, (filters.experience || []).join(','));
  put(AVAILABLE_PARAM, filters.availableThisWeek ? 'week' : '');
  put(LANGUAGE_PARAM, (filters.languages || []).join(','));
  put(WHERE_PARAM, (filters.places || []).join(','));
  put(STYLE_PARAM, (filters.styles || []).join(','));
  if (filters.minPrice != null) params.set(MIN_PARAM, String(filters.minPrice));
  if (filters.maxPrice != null) params.set(MAX_PARAM, String(filters.maxPrice));
  // Commas stay readable in a shared link (they are legal in a query string).
  const query = params.toString().replace(/%2C/g, ',');
  return query ? `?${query}` : '';
};

/** How many of the "More filters" are in use (the badge on their button). */
export const secondaryFilterCount = filters =>
  (filters.availableThisWeek ? 1 : 0) +
  (filters.languages.length > 0 ? 1 : 0) +
  (filters.places.length > 0 ? 1 : 0) +
  (filters.styles.length > 0 ? 1 : 0) +
  (filters.minPrice != null || filters.maxPrice != null ? 1 : 0);

/** The visitor has chosen nothing yet: the page shows a few coaches who are free this week. */
export const isFirstVisit = filters =>
  filters.goals.length === 0 &&
  filters.experience.length === 0 &&
  secondaryFilterCount(filters) === 0;

/** Same filters with one key replaced. */
export const withFilter = (filters, change) => ({ ...filters, ...change });

/** A chip toggled in a list: out if it is in, in if it is not. */
export const toggled = (list, key) =>
  list.includes(key) ? list.filter(k => k !== key) : [...list, key];

// ---------------------------------------------------------------------------------------------
// Sessions and coaches

const dataOf = listing => listing?.attributes?.publicData || {};
const asList = value => (Array.isArray(value) ? value : value ? [value] : []);

export const sessionGoal = listing => dataOf(listing).categoryLevel1 || null;
export const sessionTraits = listing => asList(dataOf(listing).identity);

/** A session's lowest price, in whole dollars (or the currency's major unit), or null. */
export const sessionPriceMajor = listing => {
  const price = cardPrice(listing);
  return price ? price.amount / 100 : null;
};

const overlaps = (wanted, has) => wanted.length === 0 || wanted.some(k => has.includes(k));

/**
 * Whether one session passes the goal and the "More filters" (everything except the lived-experience
 * chips and "available this week", which are about the coach and the calendar).
 */
export const sessionPasses = (listing, filters) => {
  const goals = pickedGoals(filters);
  if (goals.length > 0 && !goals.includes(sessionGoal(listing))) return false;
  const data = dataOf(listing);
  if (!overlaps(filters.languages, asList(data.language))) return false;
  if (!overlaps(filters.places, asList(data.coachlocation))) return false;
  if (!overlaps(filters.styles, asList(data.communication_style))) return false;
  const price = sessionPriceMajor(listing);
  if (filters.minPrice != null && (price == null || price < filters.minPrice)) return false;
  if (filters.maxPrice != null && (price == null || price > filters.maxPrice)) return false;
  return true;
};

/**
 * Sessions grouped by their author, in the order each coach first appears. Only findable sessions
 * count, so a coach with nothing bookable has no entry at all.
 *
 * @param {Array} listings listing entities with `author` attached
 * @returns {Array<{id: string, author: Object, sessions: Array}>}
 */
export const groupByCoach = listings => {
  const byId = new Map();
  findableSessions(listings).forEach(listing => {
    const id = listing.author.id.uuid;
    const entry = byId.get(id) || { id, author: listing.author, sessions: [] };
    entry.sessions.push(listing);
    byId.set(id, entry);
  });
  return [...byId.values()];
};

/** The lived-experience keys a coach has: the union over her sessions (they all carry the same). */
export const coachTraits = coach => [...new Set(coach.sessions.flatMap(sessionTraits))];

/**
 * Which of her sessions is "your best fit": among the ones that match, the one with the soonest free
 * time; a session with no known free time ranks after every one with a time; then the cheaper one;
 * then the earlier in the list (so the answer never flickers).
 *
 * @param {Array} sessions her matching sessions
 * @param {Object} nextAvailable `{listingId: epochMs|null}`, what the server knows
 */
export const bestFitSession = (sessions, nextAvailable = {}) => {
  const ranked = sessions.map((listing, index) => {
    const next = nextAvailable?.[listing.id.uuid];
    return {
      listing,
      index,
      next: Number.isFinite(next) ? next : Infinity,
      price: sessionPriceMajor(listing) ?? Infinity,
    };
  });
  ranked.sort((a, b) => a.next - b.next || a.price - b.price || a.index - b.index);
  return ranked[0]?.listing || null;
};

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Whether a session has a free time in the next 7 days, as far as the server has said. */
export const freeThisWeek = (listing, nextAvailable, nowMs) => {
  const next = nextAvailable?.[listing.id.uuid];
  return Number.isFinite(next) && next - nowMs <= WEEK_MS;
};

/**
 * The coaches a choice gives, each with the sessions that matched (best fit first), her other
 * sessions, and which of the client's experience picks she has.
 *
 * - With goals, a coach needs a session in any of them; with none, any session.
 * - Coaches who cover more of the picked goals come first, then those with more of the experience
 *   picks, then the one whose best-fit session is free soonest (a coach with no free time in the
 *   window, or while the dates have not loaded, goes after every coach with one), then the order
 *   coaches are listed in.
 * - With experience picks (any of them), she needs at least one.
 * - "Available this week" applies once the server has said when sessions are free; until then it is
 *   not applied (an unknown date must not empty the page).
 *
 * @param {Array} coaches from groupByCoach
 * @param {Object} filters from parseFilters
 * @param {Object} [options]
 * @param {Object} [options.nextAvailable] `{listingId: epochMs|null}`; omit while it is loading
 * @param {number} [options.nowMs]
 * @param {boolean} [options.ignoreExperience] used to count what a chip would give
 */
export const matchCoaches = (coaches, filters, options = {}) => {
  const { nextAvailable = null, nowMs = Date.now(), ignoreExperience = false } = options;
  const picks = ignoreExperience ? [] : filters.experience;
  const weekOnly = filters.availableThisWeek && nextAvailable !== null;

  return coaches
    .map(coach => {
      let matching = coach.sessions.filter(l => sessionPasses(l, filters));
      if (weekOnly) matching = matching.filter(l => freeThisWeek(l, nextAvailable, nowMs));
      const traits = coachTraits(coach);
      const matchedPicks = picks.filter(k => traits.includes(k));
      const best = bestFitSession(matching, nextAvailable || {});
      const nextFree = nextAvailable?.[best?.id?.uuid];
      const goalsCovered = new Set(
        matching.map(sessionGoal).filter(g => pickedGoals(filters).includes(g))
      ).size;
      return {
        coach,
        matching,
        best,
        others: coach.sessions.filter(l => l !== best),
        traits,
        matchedPicks,
        goalsCovered,
        nextFree: Number.isFinite(nextFree) ? nextFree : Infinity,
        passes: matching.length > 0 && (picks.length === 0 || matchedPicks.length > 0),
      };
    })
    .filter(entry => entry.passes)
    .sort(
      (a, b) =>
        b.goalsCovered - a.goalsCovered ||
        b.matchedPicks.length - a.matchedPicks.length ||
        a.nextFree - b.nextFree
    ); // stable: ties keep their order
};

/**
 * Whether an experience chip must be greyed: tapping it would give no coach for the chosen goal (and
 * the other filters). A chip that is already on is never greyed, so it can always be turned off.
 */
export const experienceChipDisabled = (key, coaches, filters, options = {}) => {
  if (filters.experience.includes(key)) return false;
  const withoutPicks = matchCoaches(coaches, filters, { ...options, ignoreExperience: true });
  return !withoutPicks.some(entry => entry.traits.includes(key));
};

/**
 * What to show for a choice:
 *   results      the coaches that match
 *   notice       true when experience picks matched nobody, so `results` are the goal's coaches
 *                without the experience ("we don't have ... with that experience yet")
 *   fewerThan3   whether to add "Other coaches you might like" below
 *   others       those other coaches (not in `results`), best-fit-first, at most `otherLimit`
 */
export const resolveResults = (coaches, filters, options = {}) => {
  const { otherLimit = 3, nextAvailable = null, nowMs = Date.now() } = options;
  let results = matchCoaches(coaches, filters, { nextAvailable, nowMs });
  let notice = false;
  if (results.length === 0 && filters.experience.length > 0) {
    const goalOnly = matchCoaches(coaches, filters, {
      nextAvailable,
      nowMs,
      ignoreExperience: true,
    });
    if (goalOnly.length > 0) {
      results = goalOnly;
      notice = true;
    }
  }
  const fewerThan3 = results.length < 3;
  let others = [];
  if (fewerThan3) {
    const shown = new Set(results.map(r => r.coach.id));
    // Suggestions ignore every choice: they are what the client has not asked for.
    const everyone = matchCoaches(coaches, parseFilters(''), { nextAvailable, nowMs });
    others = everyone.filter(r => !shown.has(r.coach.id)).slice(0, otherLimit);
  }
  return { results, notice, fewerThan3, others };
};

/**
 * The first visit's few coaches: free in the next 7 days, the soonest first. While the server has
 * not answered yet (`nextAvailable` null) there are none to show, and `pending` says why.
 */
export const featuredCoaches = (coaches, nextAvailable, nowMs = Date.now(), limit = 4) => {
  if (nextAvailable === null) return { pending: true, results: [] };
  const everyone = matchCoaches(coaches, parseFilters(''), { nextAvailable, nowMs });
  const soonest = entry => {
    const next = nextAvailable?.[entry.best?.id?.uuid];
    return Number.isFinite(next) ? next : Infinity;
  };
  const results = everyone
    .filter(entry => entry.best && freeThisWeek(entry.best, nextAvailable, nowMs))
    .sort((a, b) => soonest(a) - soonest(b))
    .slice(0, limit);
  return { pending: false, results };
};

/** The price range the sessions span, in whole dollars: the "More filters" slider's ends. */
export const priceBounds = coaches => {
  const prices = coaches
    .flatMap(c => c.sessions)
    .map(sessionPriceMajor)
    .filter(p => p != null);
  if (prices.length === 0) return { min: 0, max: 0 };
  return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
};

// ---------------------------------------------------------------------------------------------
// Words

/**
 * The headline's message id: the goal's own phrase for one goal, "grow" for two or more goals or for
 * "Not sure yet", the lived-experience one when only that is chosen, and the first visit's.
 */
export const headlineKey = filters => {
  if (isFirstVisit(filters)) return { kind: 'featured' };
  const picked = pickedGoals(filters);
  if (picked.length === 1)
    return { kind: 'goal', goalKey: GOALS.find(g => g.id === picked[0]).key };
  if (picked.length === 0 && filters.experience.length > 0) return { kind: 'experience' };
  return { kind: 'any' };
};
