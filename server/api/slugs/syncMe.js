/**
 * POST /api/slugs/sync-me
 *
 * "Give me my readable links now." Called by the app right after a coach publishes a session or
 * saves her profile, so her address exists in seconds rather than at the next loop tick (reconcile.js,
 * which also catches anything this misses). Takes no input: it acts on the logged-in coach's own
 * published sessions, with their own session, so there is nothing to forge and no way to touch
 * anyone else's. Safe to call repeatedly.
 */

const { createCookieTokenStore, getSdk, handleError } = require('../../api-util/sdk');
const store = require('./store');
const { syncCoachSlugs } = require('./sync');

module.exports = async (req, res) => {
  if (!store.isAvailable()) {
    res.status(503).json({ error: 'Not available' });
    return;
  }
  const tokenStore = createCookieTokenStore(req, res);
  const sdk = getSdk(req, res, tokenStore);

  try {
    // Identifies the caller. There is no CSRF protection in this codebase, so every state-changing
    // endpoint establishes who is calling before acting.
    const userResponse = await sdk.currentUser.show();
    const user = userResponse.data.data;
    const listingsResponse = await sdk.ownListings.query({ states: 'published', perPage: 100 });

    const result = await syncCoachSlugs({
      store,
      author: user,
      listings: listingsResponse.data.data,
      updateProfile: args => sdk.currentUser.updateProfile(args),
      updateListing: args => sdk.ownListings.update(args),
    });

    result.errors.forEach(
      ({ what, listingId, error }) =>
        console.error(`[slugs] sync-me: ${what} ${listingId || ''} failed: ${error.message}`) // eslint-disable-line no-console
    );
    res.status(200).json({
      ok: result.errors.length === 0,
      coachSlug: result.coach ? result.coach.slug : null,
      sessions: result.sessions.map(s => ({ listingId: s.listingId, sessionSlug: s.slug })),
    });
  } catch (e) {
    if (e.status) {
      handleError(res, e);
      return;
    }
    console.error(`[slugs] sync-me failed: ${e.message}`); // eslint-disable-line no-console
    res.status(502).json({ error: 'Could not set up your links' });
  }
};
