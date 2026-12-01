/**
 * GET / : the root address (platform.heyrevie.com/) has no page of its own; it sends each kind of
 * person where they belong, with a real redirect (so there is no blank flash and no landing page).
 *
 *   visitors and clients   /s (Find a coach)
 *   a coach                /listings (her sessions), unless setup is unfinished: no calendar
 *                          connected goes to /account/calendar, no payout account to /account/payments
 *
 * The same rule is in src/containers/RootRedirect/RootRedirect.js, which handles the root when it is
 * reached inside the app (after logging in, for instance); the two have the same tests, keep them in
 * step. The server cannot import that file (it is bundled for the browser), so the rule is written
 * out here once more, and kept to what the current user entity carries.
 *
 * It never blocks the page: if anything fails (Sharetribe unreachable), the request falls through to
 * normal rendering and the in-app redirect takes over.
 */

const { createCookieTokenStore, getSdk } = require('../../api-util/sdk');

const PATHS = {
  search: '/s',
  calendar: '/account/calendar',
  payments: '/account/payments',
  listings: '/listings',
};

/** Whether the current user has a working calendar connection (see src/util/calendarConnection.js). */
const calendarConnected = profile => {
  const publicData = profile.publicData || {};
  const privateData = profile.privateData || {};
  const hasConnection = !!(publicData.calendarConnected || privateData.nylasGrantId);
  return hasConnection && privateData.calendarStatus !== 'reconnect_needed';
};

/**
 * @param {Object|null} currentUser the current user entity as the API returns it, or null for a visitor
 * @returns {string} the path to send them to
 */
const rootDestinationPath = currentUser => {
  const profile = currentUser?.attributes?.profile || {};
  if (profile.publicData?.userType !== 'coach') return PATHS.search;
  if (!calendarConnected(profile)) return PATHS.calendar;
  if (!currentUser.attributes.stripeConnected) return PATHS.payments;
  return PATHS.listings;
};

const rootRedirect = async (req, res, next) => {
  try {
    const tokenStore = createCookieTokenStore(req, res);
    const sdk = getSdk(req, res, tokenStore);
    const authInfo = await sdk.authInfo();
    const loggedIn = !!authInfo && authInfo.isAnonymous === false;
    const destination = loggedIn
      ? rootDestinationPath((await sdk.currentUser.show()).data.data)
      : PATHS.search;
    // Not a permanent redirect: the answer depends on who is asking.
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.redirect(302, destination);
  } catch (e) {
    next();
  }
};

module.exports = rootRedirect;
module.exports.rootDestinationPath = rootDestinationPath;
module.exports.PATHS = PATHS;
