import React from 'react';

import { withStubbedFetch } from '../../util/stubFetchForExamples';
import { createUser, createListing } from '../../util/testData';

import NylasBookingForm from './NylasBookingForm/NylasBookingForm';
import RevieBookingPanel from './RevieBookingPanel';

/**
 * Made-up data for the booking panel's styleguide examples: fixture times and a coach, so every state
 * can be looked at without an account. Shared by RevieBookingPanel.example.js and the full session
 * page example (SessionPage.example.js).
 */

export const slots = (minutes = 60, firstDay = 3) => {
  const out = [];
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  for (let d = firstDay; d < 40; d += 1) {
    const date = new Date(day.getTime() + d * 86400000);
    // (With firstDay 1 every day is offered, so a time inside the 48 hours is always there.)
    if (firstDay >= 3 && ([0, 6].includes(date.getDay()) || d % 5 === 4)) continue;
    for (let m = 9 * 60; m + minutes <= 17 * 60; m += 60) {
      const start = date.getTime() + m * 60000;
      out.push({ start, end: start + minutes * 60000 });
    }
  }
  return out;
};

export const coach = pronouns =>
  createUser('example-coach', {
    profile: { displayName: 'Maya R.', abbreviatedName: 'MR', publicData: { pronouns } },
  });

const priceVariants = [
  { name: '30-minute session', bookingLengthInMinutes: 30, priceInSubunits: 6000 },
  { name: '60-minute session', bookingLengthInMinutes: 60, priceInSubunits: 11000 },
  { name: '90-minute session', bookingLengthInMinutes: 90, priceInSubunits: 15000 },
];
const price = { amount: 6000, currency: 'USD' };

const lengthOf = url => {
  const match = String(url).match(/priceVariantName=([^&]+)/);
  const name = match ? decodeURIComponent(match[1]) : '';
  return parseInt(name, 10) || 60;
};

export const panelProps = (state, extra = {}) => ({
  state,
  listing: createListing('example-session', { publicData: { calendarBookingEnabled: true } }),
  author: coach('she-her'),
  isOwnListing: false,
  price,
  priceVariants,
  BookingForm: NylasBookingForm,
  bookingFormProps: {
    listingId: 'example-session',
    isOwnListing: false,
    isPriceVariationsInUse: true,
    priceVariants,
    price,
    marketplaceName: 'Revie',
    onSubmit: values => console.log('submit', values),
    onFetchTransactionLineItems: () => {},
  },
  setupCardProps: {
    calendarConnected: false,
    payoutDetailsSet: false,
    profileFinished: undefined,
  },
  onContactUser: user => console.log('message', user?.id?.uuid),
  isOrderOpen: false,
  onOpenOrder: () => console.log('open sheet'),
  onCloseOrder: () => console.log('close sheet'),
  onManageDisableScrolling: () => {},
  ...extra,
});

export const Stubbed = withStubbedFetch(RevieBookingPanel, {
  '/api/nylas/availability': url => ({ slots: slots(lengthOf(url)), connected: true }),
});

// Times from tomorrow on, so one inside the 48 hours can be picked.
export const StubbedSoon = withStubbedFetch(RevieBookingPanel, {
  '/api/nylas/availability': url => ({ slots: slots(lengthOf(url), 1), connected: true }),
});
