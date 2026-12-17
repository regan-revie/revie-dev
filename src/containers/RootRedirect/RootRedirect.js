import React from 'react';
import { useSelector } from 'react-redux';

import NamedRedirect from '../../components/NamedRedirect/NamedRedirect';
import { getCalendarConnection } from '../../util/calendarConnection';
import { isCoachProfile } from '../ProfilePage/CoachProfile/profileHelpers';

/**
 * Where the root address (platform.heyrevie.com/) sends someone. Revie has no landing page of its own:
 * the marketing site is heyrevie.com, and the app starts at Find a coach.
 *
 *   visitors and clients   Find a coach (/s)
 *   a coach                her sessions (/listings), unless setup is unfinished: no calendar connected
 *                          sends her to the Calendar tab, no payout account to the Payments tab
 *
 * On a page load the server redirects first (server/api/root/rootRedirect.js, the same rule); this
 * handles the root when it is reached inside the app. The route is still named `LandingPage`: "home" is that name in a couple of dozen redirects (after
 * log in, log out, e-mail verification...), and each of them now ends up here and is sorted by who the
 * person is.
 *
 * @param {Object|null} currentUser
 * @returns {string} a route name
 */
export const rootDestination = currentUser => {
  if (!isCoachProfile(currentUser)) return 'SearchPage';
  if (!getCalendarConnection(currentUser).connected) return 'CalendarSettingsPage';
  if (!currentUser?.attributes?.stripeConnected) return 'StripePayoutPage';
  return 'ManageListingsPage';
};

/** The route component for `/`. It draws nothing itself: it only redirects (also on the server). */
const RootRedirect = () => {
  const currentUser = useSelector(state => state.user.currentUser);
  const authInfoLoaded = useSelector(state => state.auth.authInfoLoaded);
  const isAuthenticated = useSelector(state => state.auth.isAuthenticated);

  // Who is asking is not known yet (the server render, where the server has already redirected, or
  // the first moments in the browser), or they are logged in but their user has not arrived: wait
  // rather than send a coach to the wrong place.
  if (!authInfoLoaded || (isAuthenticated && !currentUser)) return null;

  return <NamedRedirect name={rootDestination(currentUser)} />;
};

export default RootRedirect;
