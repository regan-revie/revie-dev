/**
 * The loop pass that gives every coach with a published session her readable address, and keeps it
 * right when a name or a title changes. Runs on the one-minute tick (server/jobs/index.js).
 *
 * Idempotent: a coach whose slugs and copies are all current costs a few indexed reads (and the
 * listings query, which the job runner shares with the other loops: server/jobs/publishedListings.js). A coach
 * whose update failed is left alone for ten minutes before it is tried again, so one bad record does
 * not log the same error every minute.
 */

const log = require('../../log');
const integration = require('../nylas/integration');
const { publishedListingsByCoach } = require('../coachTraits/backfill');
const store = require('./store');
const { syncCoachSlugs, didChange } = require('./sync');

const RETRY_FAILED_AFTER_MS = 10 * 60 * 1000;
const failedAt = new Map();

/** `getListingsByCoach`: `sdk => Promise<Map(userId -> {author, listings})>`; defaults to a fresh query. */
const runSlugSync = async ({
  now = Date.now(),
  getListingsByCoach = publishedListingsByCoach,
} = {}) => {
  const sdk = integration.getIntegrationSdk();
  if (!sdk || !store.isAvailable()) return { skipped: true };

  const byCoach = await getListingsByCoach(sdk);
  const summary = { coaches: byCoach.size, changed: 0, failed: 0 };

  for (const [userId, { author, listings }] of byCoach) {
    if (now - (failedAt.get(userId) || 0) < RETRY_FAILED_AFTER_MS) continue; // eslint-disable-line no-continue
    try {
      // eslint-disable-next-line no-await-in-loop
      const result = await syncCoachSlugs({
        store,
        author,
        listings,
        updateProfile: args => sdk.users.updateProfile({ id: author.id, ...args }),
        updateListing: args => sdk.listings.update(args),
      });
      if (didChange(result)) summary.changed += 1;
      if (result.errors.length > 0) {
        failedAt.set(userId, now);
        summary.failed += 1;
        result.errors.forEach(e =>
          log.error(e.error, 'slug-sync-failed', { userId, what: e.what })
        );
      } else {
        failedAt.delete(userId);
      }
    } catch (e) {
      failedAt.set(userId, now);
      summary.failed += 1;
      log.error(e, 'slug-sync-failed', { userId });
    }
  }
  return summary;
};

module.exports = { runSlugSync };
