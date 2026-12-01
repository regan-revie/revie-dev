/**
 * Bring one coach's slugs in step with her name and her sessions, and copy them onto the coach and
 * the listings so the page can build links from data it already has.
 *
 *   database   coach_slugs / session_slugs: the authority (store.js)
 *   user       publicData.coachSlug
 *   listing    publicData.coachSlug and publicData.sessionSlug
 *
 * A coach gets a slug once she has a published session ("created when a coach publishes her first
 * session"), so a coach with none is skipped. Everything is idempotent: run again with nothing
 * changed, it writes nothing. The database is written first; if copying onto the coach or a listing
 * then fails, the next pass sees the difference and copies again, so a failure is never silent.
 *
 * The SDK calls are passed in, so the loop, the sync endpoint (which acts as the coach herself) and
 * the backfill script (Integration API) all share this, and tests use a fake.
 */

const { ensureCoachSlug, ensureSessionSlug } = require('./ensure');

const COACH_SLUG_KEY = 'coachSlug';
const SESSION_SLUG_KEY = 'sessionSlug';

const idOf = id => (id && id.uuid) || id;

/**
 * @param {object} params
 * @param {object} params.store slug store (store.js or memoryStore.js)
 * @param {object} params.author the coach as the API returns her (`id`, `attributes.profile`)
 * @param {object[]} params.listings her published listings
 * @param {Function} params.updateProfile `({publicData}) => Promise`, for the coach's own profile
 * @param {Function} params.updateListing `({id, publicData}) => Promise`
 * @param {boolean} [params.dryRun] work out the slugs and report them, write nothing to Sharetribe
 *   (the store should then be a memory store over the real one, so nothing is claimed either)
 */
const syncCoachSlugs = async ({
  store,
  author,
  listings,
  updateProfile,
  updateListing,
  dryRun,
}) => {
  const userId = idOf(author.id);
  const result = { userId, skipped: null, coach: null, sessions: [], errors: [] };

  if (!listings || listings.length === 0) {
    result.skipped = 'no published sessions';
    return result;
  }

  const profile = author.attributes?.profile || {};
  const coach = await ensureCoachSlug({
    store,
    userId,
    displayName: profile.displayName,
    firstName: profile.firstName,
    lastName: profile.lastName,
  });
  result.coach = coach;

  const needsProfileCopy = profile.publicData?.[COACH_SLUG_KEY] !== coach.slug;
  if (needsProfileCopy) {
    result.coach = { ...coach, copied: !dryRun };
    if (!dryRun) {
      try {
        await updateProfile({ publicData: { [COACH_SLUG_KEY]: coach.slug } });
      } catch (error) {
        result.errors.push({ what: 'profile', error });
        result.coach = { ...coach, copied: false };
      }
    }
  }

  for (const listing of listings) {
    const listingId = idOf(listing.id);
    const publicData = listing.attributes?.publicData || {};
    // eslint-disable-next-line no-await-in-loop
    const session = await ensureSessionSlug({
      store,
      coachUserId: userId,
      listingId,
      title: listing.attributes?.title,
    });

    const diff = {};
    if (publicData[SESSION_SLUG_KEY] !== session.slug) diff[SESSION_SLUG_KEY] = session.slug;
    if (publicData[COACH_SLUG_KEY] !== coach.slug) diff[COACH_SLUG_KEY] = coach.slug;

    const entry = { listingId, ...session, copied: false };
    if (Object.keys(diff).length > 0 && !dryRun) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await updateListing({ id: listing.id, publicData: diff });
        entry.copied = true;
      } catch (error) {
        result.errors.push({ what: 'listing', listingId, error });
      }
    }
    entry.needsCopy = Object.keys(diff).length > 0;
    result.sessions.push(entry);
  }
  return result;
};

/** Whether a pass changed anything worth logging. */
const didChange = result =>
  Boolean(result.coach?.changed) || result.sessions.some(s => s.changed || s.copied);

module.exports = { syncCoachSlugs, didChange, COACH_SLUG_KEY, SESSION_SLUG_KEY };
