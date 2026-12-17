/**
 * This file contains server side endpoints that can be used to perform backend
 * tasks that can not be handled in the browser.
 *
 * The endpoints should not clash with the application routes. Therefore, the
 * endpoints are prefixed in the main server where this file is used.
 */

const express = require('express');
const bodyParser = require('body-parser');
const { deserialize } = require('./api-util/sdk');

const initiateLoginAs = require('./api/initiate-login-as');
const loginAs = require('./api/login-as');
const transactionLineItems = require('./api/transaction-line-items');
const initiatePrivileged = require('./api/initiate-privileged');
const transitionPrivileged = require('./api/transition-privileged');
const deleteAccount = require('./api/delete-account');
const promoCheck = require('./api/promo/checkEndpoint');
const nylasWebhooks = require('./api/nylas/webhooks');
const nylasConnect = require('./api/nylas/connect');
const nylasCallback = require('./api/nylas/callback');
const nylasAvailability = require('./api/nylas/availabilityEndpoint');
const findACoachDetails = require('./api/findACoach/details');
const nylasEnableListing = require('./api/nylas/enableListing');
const nylasSyncMe = require('./api/nylas/syncMe');
const coachTraitsSyncMe = require('./api/coachTraits/syncMe');
const slugsSyncMe = require('./api/slugs/syncMe');
const { resolveCoach, resolveSession } = require('./api/slugs/resolveEndpoints');
const nylasCreateBooking = require('./api/nylas/createBookingEndpoint');
const nylasCancelBooking = require('./api/nylas/cancelBookingEndpoint');
const nylasRescheduleBooking = require('./api/nylas/rescheduleBookingEndpoint');
const nylasBookingStatus = require('./api/nylas/bookingStatusEndpoint');
const nylasCalendarLink = require('./api/nylas/calendarLinkEndpoint');

const createUserWithIdp = require('./api/auth/createUserWithIdp');

const { authenticateFacebook, authenticateFacebookCallback } = require('./api/auth/facebook');
const { authenticateGoogle, authenticateGoogleCallback } = require('./api/auth/google');

const router = express.Router();

// ================ API router middleware: ================ //

// Parse Transit body first to a string
router.use(
  bodyParser.text({
    type: 'application/transit+json',
  })
);

// Deserialize Transit body string to JS data
router.use((req, res, next) => {
  if (req.get('Content-Type') === 'application/transit+json' && typeof req.body === 'string') {
    try {
      req.body = deserialize(req.body);
    } catch (e) {
      console.error('Failed to parse request body as Transit:');
      console.error(e);
      res.status(400).send('Invalid Transit in request body.');
      return;
    }
  }
  next();
});

// ================ API router endpoints: ================ //

router.get('/initiate-login-as', initiateLoginAs);
router.get('/login-as', loginAs);
router.post('/transaction-line-items', transactionLineItems);
router.post('/initiate-privileged', initiatePrivileged);
router.post('/transition-privileged', transitionPrivileged);
router.post('/delete-account', deleteAccount);
// Revie promo codes: "is this code good for me?" (checkout's Apply button). See server/api/promo/.
router.post('/promo/check', promoCheck);

// Nylas webhooks.
//
// These carry their own JSON body parser instead of relying on the Transit middleware above.
// Nylas sends plain application/json, which that middleware leaves unparsed, and the webhook
// signature is an HMAC over the exact bytes sent - so `verify` stashes the raw buffer before
// anything can reserialise it. Scoped to this route so the Transit endpoints are untouched.
const nylasRawJson = bodyParser.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
});

// GET answers Nylas's ?challenge= ownership check; POST receives signed notifications.
router.get('/nylas/webhooks', nylasWebhooks.challenge);
router.post('/nylas/webhooks', nylasRawJson, nylasWebhooks.receive);

// Coach calendar connection. /connect starts Nylas Hosted Authentication for the logged-in
// coach; /callback is the redirect_uri Nylas returns them to, and must be registered as a
// Callback URI on the Nylas application.
router.get('/nylas/connect', nylasConnect);
router.get('/nylas/callback', nylasCallback);

// Slots for the booking form. Proxied rather than called from the browser so the notice-period
// filter cannot be edited away client-side, and because minting a Scheduler session needs the API key.
router.get('/nylas/availability', nylasAvailability);

// Find a coach: when each session is next free and how each coach is rated, for the whole page in one
// call, remembered on the server so a page view costs no Sharetribe credits of its own. See
// server/api/findACoach/details.js.
router.get('/find-a-coach/details', findACoachDetails);

// A coach opting a listing into calendar booking: pushes their Scheduler configuration and
// records it on the listing. Uses the Transit body parser above, like the other client-called
// endpoints, since it is called from the app rather than by Nylas.
router.post('/nylas/enable-listing', nylasEnableListing);

// The server keeps session listings bookable by itself (server/api/nylas/reconcile.js); this makes
// the logged-in coach's own listings catch up immediately, e.g. after saving working hours.
router.post('/nylas/sync-me', nylasSyncMe);
// Copies the coach's profile traits (language, location, ...) onto their listings so search can filter on them.
router.post('/coach-traits/sync-me', coachTraitsSyncMe);

// Readable links (/coach/maya-r, /coach/maya-r/her-session): give the logged-in coach hers now, and
// let the pages ask whose a slug is. See server/api/slugs/.
router.post('/slugs/sync-me', slugsSyncMe);
router.get('/slugs/coach/:slug', resolveCoach);
router.get('/slugs/session/:coachSlug/:sessionSlug', resolveSession);

// The call that actually creates the Nylas booking, once a client's payment is confirmed. See
// server/api/nylas/createBookingEndpoint.js for why this exists at all.
router.post('/nylas/create-booking', nylasCreateBooking);

// Client-initiated cancel/reschedule, since Nylas's own hosted cancel/reschedule links cannot work
// against a private Scheduler configuration - see cancelBookingEndpoint.js.
router.post('/nylas/cancel-booking', nylasCancelBooking);
router.post('/nylas/reschedule-booking', nylasRescheduleBooking);

// What a client/coach-facing UI should show as the session time - our own database when a
// reschedule has moved it, since Sharetribe's own booking record cannot be edited in place.
router.get('/nylas/booking-status', nylasBookingStatus);

// The client's "Add to calendar" link (from the "You're booked" email): the booking's calendar file,
// opened by an unguessable token, no login. See server/api/nylas/calendarLinkEndpoint.js.
router.get('/nylas/calendar/:token/revie-session.ics', nylasCalendarLink);

// Create user with identity provider (e.g. Facebook or Google)
// This endpoint is called to create a new user after user has confirmed
// they want to continue with the data fetched from IdP (e.g. name and email)
router.post('/auth/create-user-with-idp', createUserWithIdp);

// Facebook authentication endpoints

// This endpoint is called when user wants to initiate authenticaiton with Facebook
router.get('/auth/facebook', authenticateFacebook);

// This is the route for callback URL the user is redirected after authenticating
// with Facebook. In this route a Passport.js custom callback is used for calling
// loginWithIdp endpoint in Sharetribe Auth API to authenticate user to the marketplace
router.get('/auth/facebook/callback', authenticateFacebookCallback);

// Google authentication endpoints

// This endpoint is called when user wants to initiate authenticaiton with Google
router.get('/auth/google', authenticateGoogle);

// This is the route for callback URL the user is redirected after authenticating
// with Google. In this route a Passport.js custom callback is used for calling
// loginWithIdp endpoint in Sharetribe Auth API to authenticate user to the marketplace
router.get('/auth/google/callback', authenticateGoogleCallback);

module.exports = router;
