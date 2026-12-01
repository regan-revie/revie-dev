/**
 * One-off backfill of slugs for coaches who already have published sessions, run from
 * scripts/coach-slugs-backfill.js. It is the same function the loop and the sync endpoint use
 * (sync.js), so this is only "do it for everyone now".
 *
 * Default is nothing: the caller says dryRun (work out and report every slug, write nothing, claim
 * nothing in the database) or apply. A dry run plans on top of what the database already holds, so a
 * second Maya R. is shown as maya-r-2 exactly as --apply would give her.
 *
 * The report names coaches and sessions by id and shows only slugs. A slug contains the coach's first
 * display name, which is public on her profile already.
 */

const { publishedListingsByCoach } = require('../coachTraits/backfill');
const { createMemoryStore } = require('./memoryStore');
const { syncCoachSlugs } = require('./sync');

/**
 * @param {object} params
 * @param {object} params.sdk Integration SDK
 * @param {object} params.store the real slug store
 * @param {boolean} params.dryRun
 */
const runSlugBackfill = async ({ sdk, store, dryRun }) => {
  const byCoach = await publishedListingsByCoach(sdk);
  const working = dryRun ? createMemoryStore(store) : store;
  const rows = [];
  const totals = { coaches: byCoach.size, coachesChanged: 0, sessionsChanged: 0, errors: 0 };

  for (const [userId, { author, listings }] of byCoach) {
    // eslint-disable-next-line no-await-in-loop
    const result = await syncCoachSlugs({
      store: working,
      author,
      listings,
      updateProfile: args => sdk.users.updateProfile({ id: author.id, ...args }),
      updateListing: args => sdk.listings.update(args),
      dryRun,
    });
    const sessionsToChange = result.sessions.filter(s => s.changed || s.needsCopy);
    if (result.coach?.changed || sessionsToChange.length > 0 || result.errors.length > 0) {
      if (result.coach?.changed) totals.coachesChanged += 1;
      totals.sessionsChanged += sessionsToChange.length;
      totals.errors += result.errors.length;
      rows.push({
        userId,
        coachSlug: result.coach?.slug,
        // On a rename (display name differs from the slug she has): the one that will keep redirecting.
        previousCoachSlug: result.coach?.renamed ? result.coach.previous : undefined,
        coachChanged: Boolean(result.coach?.changed),
        sessions: sessionsToChange.map(s => ({ listingId: s.listingId, sessionSlug: s.slug })),
        errors: result.errors.map(e => `${e.what}: ${e.error.message}`),
      });
    }
  }
  return { rows, totals };
};

module.exports = { runSlugBackfill };
