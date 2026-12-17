// These helpers are calling this template's own server-side routes
// so, they are not directly calling Marketplace API or Integration API.
// You can find these api endpoints from 'server/api/...' directory

import appSettings from '../config/settings';
import { withNetworkRetry } from './networkError';
import { types as sdkTypes, transit } from './sdkLoader';
import Decimal from 'decimal.js';

export const apiBaseUrl = marketplaceRootURL => {
  const port = process.env.REACT_APP_DEV_API_SERVER_PORT;
  const useDevApiServer = process.env.NODE_ENV === 'development' && !!port;

  // In development, the dev API server is running in a different port
  if (useDevApiServer) {
    return `http://localhost:${port}`;
  }

  // Otherwise, use the given marketplaceRootURL parameter or the same domain and port as the frontend
  return marketplaceRootURL ? marketplaceRootURL.replace(/\/$/, '') : `${window.location.origin}`;
};

// Application type handlers for JS SDK.
//
// NOTE: keep in sync with `typeHandlers` in `server/api-util/sdk.js`
export const typeHandlers = [
  // Use Decimal type instead of SDK's BigDecimal.
  {
    type: sdkTypes.BigDecimal,
    customType: Decimal,
    writer: v => new sdkTypes.BigDecimal(v.toString()),
    reader: v => new Decimal(v.value),
  },
];

const serialize = data => {
  return transit.write(data, { typeHandlers, verbose: appSettings.sdk.transitVerbose });
};

const deserialize = str => {
  return transit.read(str, { typeHandlers });
};

const methods = {
  POST: 'POST',
  GET: 'GET',
  PUT: 'PUT',
  PATCH: 'PATCH',
  DELETE: 'DELETE',
};

// If server/api returns data from SDK, you should set Content-Type to 'application/transit+json'
const request = (path, options = {}) => {
  const url = `${apiBaseUrl()}${path}`;
  const { credentials, headers, body, ...rest } = options;

  // If headers are not set, we assume that the body should be serialized as transit format.
  const shouldSerializeBody =
    (!headers || headers['Content-Type'] === 'application/transit+json') && body;
  const bodyMaybe = shouldSerializeBody ? { body: serialize(body) } : {};

  const fetchOptions = {
    credentials: credentials || 'include',
    // Since server/api mostly talks to Marketplace API using SDK,
    // we default to 'application/transit+json' as content type (as SDK uses transit).
    headers: headers || { 'Content-Type': 'application/transit+json' },
    ...bodyMaybe,
    ...rest,
  };

  return window.fetch(url, fetchOptions).then(res => {
    const contentTypeHeader = res.headers.get('Content-Type');
    const contentType = contentTypeHeader ? contentTypeHeader.split(';')[0] : null;

    if (res.status >= 400) {
      return res.json().then(data => {
        let e = new Error();
        e = Object.assign(e, data);

        throw e;
      });
    }
    if (contentType === 'application/transit+json') {
      return res.text().then(deserialize);
    } else if (contentType === 'application/json') {
      return res.json();
    }
    return res.text();
  });
};

// Keep the previous parameter order for the post method.
// For now, only POST has own specific function, but you can create more or use request directly.
const post = (path, body, options = {}) => {
  const requestOptions = {
    ...options,
    method: methods.POST,
    body,
  };

  return request(path, requestOptions);
};

// Bookable slots for a listing, computed from the coach's connected calendar.
//
// See server/api/nylas/availabilityEndpoint.js. Proxied through our own server rather than called
// against Nylas directly, because the coach's notice period is enforced there - a filter applied in
// the browser would be one devtools edit away from being bypassed.
//
// Returns { slots: [{ start, end }], connected } with times in epoch milliseconds. `connected`
// false means the coach has not linked a calendar yet, which is a normal state rather than an error.
//
// Slots are for one session length: pass `priceVariantName` (the booking form) or `lengthMinutes`
// (rescheduling an existing session). Each length has its own Nylas configuration on the server.
export const nylasAvailability = ({ listingId, start, end, priceVariantName, lengthMinutes }) => {
  const params = new URLSearchParams({ listingId });
  if (priceVariantName) {
    params.set('priceVariantName', priceVariantName);
  }
  if (lengthMinutes) {
    params.set('lengthMinutes', String(lengthMinutes));
  }
  if (start) {
    params.set('start', start);
  }
  if (end) {
    params.set('end', end);
  }

  return request(`/api/nylas/availability?${params.toString()}`, {
    method: methods.GET,
    headers: { 'Content-Type': 'application/json' },
  });
};

// Find a coach: when each session is next free and each coach's ratings, for the whole page in one
// call (server/api/findACoach/details.js remembers the answers, so this costs no Sharetribe credits
// of its own). Resolves to `{ nextAvailable: {listingId: epochMs|null}, ratings: {userId: number[]} }`.
export const findACoachDetails = ({ sessionIds, coachIds }) => {
  const params = new URLSearchParams({
    sessions: (sessionIds || []).join(','),
    coaches: (coachIds || []).join(','),
  });
  return request(`/api/find-a-coach/details?${params.toString()}`, {
    method: methods.GET,
    headers: { 'Content-Type': 'application/json' },
  });
};

// Tell Nylas a booking happened, once a transaction's payment is confirmed.
//
// See server/api/nylas/createBookingEndpoint.js. Without this call nothing ever creates the actual
// Nylas booking, so the coach's calendar never fills in and the booking.created webhook that
// confirms the Sharetribe transaction never fires.
export const nylasCreateBooking = ({ transactionId }) => {
  return post('/api/nylas/create-booking', { transactionId });
};

// Client-initiated cancel/reschedule. See server/api/nylas/cancelBookingEndpoint.js for why these
// exist at all: Nylas's own hosted cancel/reschedule links cannot work against a private Scheduler
// configuration, so this app has to offer the action itself.
export const nylasCancelBooking = ({ transactionId }) => {
  return post('/api/nylas/cancel-booking', { transactionId });
};

export const nylasRescheduleBooking = ({ transactionId, start, end }) => {
  return post('/api/nylas/reschedule-booking', { transactionId, start, end });
};

// Make the logged-in coach's published session listings bookable now (configurations, hours,
// calendar, process alias). The server also does this by itself every minute; this is for the moment
// a coach saves their working hours. See server/api/nylas/syncMe.js.
export const nylasSyncMe = () => {
  return post('/api/nylas/sync-me', {});
};

// "Is this promo code good for me?" Asked when the client presses Apply at checkout, so the answer
// (or a friendly reason) comes at once. Answers { ok: true, code, percentOff } or
// { ok: false, reason }. Reserves nothing: the real booking checks again. See
// server/api/promo/checkEndpoint.js.
export const promoCheck = ({ code }) => {
  return post('/api/promo/check', { code });
};

// Copies the coach's profile traits (language, location, ...) onto their session listings so
// search can filter on them. See server/api/coachTraits/syncMe.js.
export const coachTraitsSyncMe = () => {
  return post('/api/coach-traits/sync-me', {});
};

// The session time to actually display: our own database once a reschedule has moved it,
// Sharetribe's original booking record otherwise. See bookingStatusEndpoint.js.
// With `links`, an active session also comes back with `meetLink` and `calendarUrl` (the booking
// page's first load; its polling after a reschedule leaves them out).
export const nylasBookingStatus = ({ transactionId, links = false }) => {
  const params = new URLSearchParams({ transactionId, ...(links ? { links: '1' } : {}) });
  return request(`/api/nylas/booking-status?${params.toString()}`, {
    method: methods.GET,
    headers: { 'Content-Type': 'application/json' },
  });
};

// Whose a readable address is: /coach/{slug} and /coach/{slug}/{session}. See server/api/slugs/ and
// src/ducks/slugs.duck.js. Both answer 404 for an address nobody has.
export const slugResolveCoach = slug =>
  request(`/api/slugs/coach/${encodeURIComponent(slug)}`, {
    method: methods.GET,
    headers: { 'Content-Type': 'application/json' },
  });

export const slugResolveSession = (coachSlug, sessionSlug) =>
  request(
    `/api/slugs/session/${encodeURIComponent(coachSlug)}/${encodeURIComponent(sessionSlug)}`,
    { method: methods.GET, headers: { 'Content-Type': 'application/json' } }
  );

// "Give me my readable links now": called after a coach publishes a session or saves her profile.
// See server/api/slugs/syncMe.js. A failure is harmless: the server's loop does it within a minute.
export const slugsSyncMe = () => {
  return post('/api/slugs/sync-me', {});
};

// Fetch transaction line items from the local API endpoint.
//
// See `server/api/transaction-line-items.js` to see what data should
// be sent in the body.
export const transactionLineItems = body => {
  // Revie: a price estimate changes nothing, so one dropped connection is retried quietly instead
  // of showing the client an error for a number that could simply be asked for again. Deliberately
  // NOT done for initiatePrivileged below: a network error does not say whether that request
  // reached the server, so repeating it could start a second transaction.
  return withNetworkRetry(() => post('/api/transaction-line-items', body));
};

// Initiate a privileged transaction.
//
// With privileged transitions, the transactions need to be created
// from the backend. This endpoint enables sending the order data to
// the local backend, and passing that to the Marketplace API.
//
// See `server/api/initiate-privileged.js` to see what data should be
// sent in the body.
export const initiatePrivileged = body => {
  return post('/api/initiate-privileged', body);
};

// Transition a transaction with a privileged transition.
//
// This is similar to the `initiatePrivileged` above. It will use the
// backend for the transition. The backend endpoint will add the
// payment line items to the transition params.
//
// See `server/api/transition-privileged.js` to see what data should
// be sent in the body.
export const transitionPrivileged = body => {
  return post('/api/transition-privileged', body);
};

// Create user with identity provider (e.g. Facebook or Google)
//
// If loginWithIdp api call fails and user can't authenticate to Marketplace API with idp
// we will show option to create a new user with idp.
// For that user needs to confirm data fetched from the idp.
// After the confirmation, this endpoint is called to create a new user with confirmed data.
//
// See `server/api/auth/createUserWithIdp.js` to see what data should
// be sent in the body.
export const createUserWithIdp = body => {
  return post('/api/auth/create-user-with-idp', body);
};

// Check if user can be deleted and then delete the user. Endpoint logic
// must be modified to accommodate the transaction processes used in
// the marketplace.
export const deleteUserAccount = body => {
  return post('/api/delete-account', body);
};
