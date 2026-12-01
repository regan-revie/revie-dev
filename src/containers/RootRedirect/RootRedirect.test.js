import React from 'react';
import '@testing-library/jest-dom';

import { createCurrentUser } from '../../util/testData';
import {
  renderWithProviders as render,
  getRouteConfiguration,
  getHostedConfiguration,
} from '../../util/testHelpers';

import RootRedirect, { rootDestination } from './RootRedirect';

// The real redirect needs a router; what matters here is where it points.
jest.mock('../../components/NamedRedirect/NamedRedirect', () => ({
  __esModule: true,
  default: ({ name }) => `redirect:${name}`,
}));

const user = ({ userType, calendar = false, stripe = false } = {}) => {
  const base = createCurrentUser('u1');
  return {
    ...base,
    attributes: {
      ...base.attributes,
      stripeConnected: stripe,
      profile: {
        ...base.attributes.profile,
        publicData: { userType, ...(calendar ? { calendarConnected: true } : {}) },
      },
    },
  };
};

describe('rootDestination: where the root address sends each kind of person', () => {
  it('sends visitors (no user) to Find a coach', () => {
    expect(rootDestination(null)).toBe('SearchPage');
    expect(rootDestination(undefined)).toBe('SearchPage');
  });

  it('sends a client to Find a coach', () => {
    expect(rootDestination(user({ userType: 'client' }))).toBe('SearchPage');
    expect(rootDestination(user({ userType: 'client', calendar: true, stripe: true }))).toBe(
      'SearchPage'
    );
  });

  it('sends a coach whose setup is finished to her sessions', () => {
    expect(rootDestination(user({ userType: 'coach', calendar: true, stripe: true }))).toBe(
      'ManageListingsPage'
    );
  });

  it('sends a coach with no calendar to the Calendar tab, then one with no payouts to Payments', () => {
    expect(rootDestination(user({ userType: 'coach', stripe: true }))).toBe('CalendarSettingsPage');
    expect(rootDestination(user({ userType: 'coach' }))).toBe('CalendarSettingsPage');
    expect(rootDestination(user({ userType: 'coach', calendar: true }))).toBe('StripePayoutPage');
  });
});

describe('RootRedirect', () => {
  const hostedConfig = getHostedConfiguration();
  const routeConfiguration = getRouteConfiguration(hostedConfig.layout);

  // Where the page redirects to, by route name ('' while it waits).
  const redirectsTo = initialState => {
    const { container } = render(<RootRedirect />, {
      initialState,
      config: hostedConfig,
      routeConfiguration,
    });
    return container.textContent;
  };

  it('redirects a visitor to Find a coach', () => {
    expect(
      redirectsTo({
        auth: { authInfoLoaded: true, isAuthenticated: false },
        user: { currentUser: null },
      })
    ).toBe('redirect:SearchPage');
  });

  it('redirects a client to Find a coach and a finished coach to her sessions', () => {
    expect(
      redirectsTo({
        auth: { authInfoLoaded: true, isAuthenticated: true },
        user: { currentUser: user({ userType: 'client' }) },
      })
    ).toBe('redirect:SearchPage');
    expect(
      redirectsTo({
        auth: { authInfoLoaded: true, isAuthenticated: true },
        user: { currentUser: user({ userType: 'coach', calendar: true, stripe: true }) },
      })
    ).toBe('redirect:ManageListingsPage');
  });

  it('redirects a coach with setup to finish to that step', () => {
    expect(
      redirectsTo({
        auth: { authInfoLoaded: true, isAuthenticated: true },
        user: { currentUser: user({ userType: 'coach' }) },
      })
    ).toBe('redirect:CalendarSettingsPage');
  });

  it('waits, redirecting nowhere, until it is known whether anyone is logged in', () => {
    expect(redirectsTo({ auth: { authInfoLoaded: false }, user: { currentUser: null } })).toBe('');
  });

  it('waits, redirecting nowhere, while a logged-in user has not loaded yet', () => {
    expect(
      redirectsTo({
        auth: { authInfoLoaded: true, isAuthenticated: true },
        user: { currentUser: null },
      })
    ).toBe('');
  });
});
