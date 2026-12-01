import React, { useEffect } from 'react';

import { types as sdkTypes } from '../../../util/sdkLoader';
import { withStubbedFetch } from '../../../util/stubFetchForExamples';
import { createCurrentUser, createUser, createListing, createReview } from '../../../util/testData';
import { withPhoto } from '../../../components/CoachPhoto/CoachPhoto.fixture';

import CoachProfile from './CoachProfile';

const { Money } = sdkTypes;

/**
 * Styleguide examples for the coach profile page (docs/design/coach-profile/), with a made-up coach,
 * sessions and reviews, so every state can be looked at without an account: with and without
 * reviews, with and without a bookable session, and the coach's own view. Open one as
 * /styleguide/c/CoachProfile/<Example>/raw?bare=1 for the page without the styleguide around it.
 */

const useBareStyleguide = () =>
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get('bare')) return;
    const nav = document.querySelector('[class*="StyleguidePage_navBar"]');
    const main = document.querySelector('[class*="StyleguidePage_main"]');
    const root = document.querySelector('#styleguide');
    const heading = document.querySelector('[class*="contentHeading"]');
    if (nav) nav.style.display = 'none';
    if (heading) heading.style.display = 'none';
    if (main) main.style.cssText = 'width:100%;max-width:none;margin:0;padding:0;flex:1 1 100%';
    if (root) {
      root.style.display = 'block';
      root.style.padding = '0';
    }
  }, []);

const coach = (extra = {}, publicData = {}) =>
  createUser('example-coach', {
    profile: {
      firstName: 'Maya',
      lastName: 'Roberts',
      displayName: 'Maya R.',
      abbreviatedName: 'MR',
      bio:
        "Twelve years in HR taught me who gets promoted and why. Now I help you go after the role you actually want.\n\nI spent twelve years watching brilliant women get passed over for roles they'd have been great at, mostly because nobody had helped them say out loud what they wanted. Now that's the whole job.\n\nOutside of coaching I'm raising two small kids in Bristol, which means I'm very good at deciding things quickly.\n\nBefore HR I was a recruiter, so I've sat on both sides of the table.",
      publicData: {
        userType: 'coach',
        coachSlug: 'maya-r',
        pronouns: 'she-her',
        certifications: ['acc'],
        location: 'uk',
        languages: ['english', 'spanish'],
        personality_identifier: [
          'single-parent',
          'adhd',
          'first-generation',
          'neurodivergent',
          'caregiver',
          'chronic-illness',
          'first-generation',
        ],
        communication_style: ['direct', 'supportive', 'analytical'],
        focusareas: ['values', 'career', 'reframing'],
        sociallink: 'https://www.linkedin.com/in/example',
        coach_title: 'Career coach for women stepping into their first leadership role',
        clients_love:
          "Clients love working with me because I'll say the thing your friends are too polite to say, then help you do something about it.",
        ...publicData,
      },
    },
    ...extra,
  });

const session = (id, title, outcome, variants, extra = {}) =>
  createListing(id, {
    title,
    state: 'published',
    price: new Money(variants[0].priceInSubunits, 'USD'),
    publicData: {
      calendarBookingEnabled: true,
      coachSlug: 'maya-r',
      sessionSlug: id,
      outcome_1: outcome,
      priceVariants: variants,
      ...extra,
    },
  });

const sessions = [
  session(
    'career-move',
    'Get clear on your next career move, then make it.',
    'One decision made, or one clear test to run before you make it',
    [
      { name: '30 minutes', bookingLengthInMinutes: 30, priceInSubunits: 6000 },
      { name: '60 minutes', bookingLengthInMinutes: 60, priceInSubunits: 11000 },
      { name: '90 minutes', bookingLengthInMinutes: 90, priceInSubunits: 15000 },
    ]
  ),
  session(
    'first-90-days',
    'Walk into your first 90 days as a manager, with a plan.',
    'A 90-day plan you can show your new boss in week one',
    [{ name: '60 minutes', bookingLengthInMinutes: 60, priceInSubunits: 11000 }]
  ),
  session(
    'the-hard-conversation',
    'Have the conversation you keep putting off, and say it well.',
    'The first two sentences, written and rehearsed',
    [
      { name: '30 minutes', bookingLengthInMinutes: 30, priceInSubunits: 7000 },
      { name: '60 minutes', bookingLengthInMinutes: 60, priceInSubunits: 12000 },
    ]
  ),
];

const reviewOf = (id, rating, content, createdAt, title, type = 'ofProvider') =>
  createReview(
    id,
    { rating, content, createdAt, type },
    {
      author: createUser(`reviewer-${id}`, {
        profile: { displayName: `Reviewer ${id}`, abbreviatedName: 'R' },
      }),
      listing: createListing(`rev-${id}`, { title }),
    }
  );

const reviews = [
  reviewOf(
    'Priya',
    5,
    'I came in sure I needed a new job. I left knowing I needed one hard conversation with my boss. I had it the next week.',
    new Date(Date.UTC(2026, 9, 12)),
    'Get clear on your next career move, then make it.'
  ),
  reviewOf(
    'Hannah',
    5,
    "Maya doesn't let you hide behind 'it's complicated'. Kind, fast, and very direct. Exactly what I was paying for.",
    new Date(Date.UTC(2026, 9, 2)),
    'Walk into your first 90 days as a manager, with a plan.'
  ),
  reviewOf(
    'Sofia',
    5,
    "I've done coaching before and walked away with a nice feeling. This time I walked away with a plan.",
    new Date(Date.UTC(2026, 8, 3)),
    'Get clear on your next career move, then make it.'
  ),
  reviewOf(
    'Ana',
    4,
    'Direct, warm, practical.',
    new Date(Date.UTC(2026, 7, 21)),
    'Get clear on your next career move, then make it.'
  ),
  // The coach's own review of a client: never shown.
  reviewOf('Client', 5, 'A joy to work with.', new Date(Date.UTC(2026, 9, 20)), 'x', 'ofCustomer'),
];

const Stubbed = withStubbedFetch(
  props => {
    useBareStyleguide();
    return (
      <CoachProfile scrollingDisabled={false} currentUser={null} isOwnProfile={false} {...props} />
    );
  },
  {
    '/api/nylas/availability': () => {
      const start = new Date();
      start.setDate(start.getDate() + 4);
      start.setHours(10, 0, 0, 0);
      return {
        slots: [{ start: start.getTime(), end: start.getTime() + 3600000 }],
        connected: true,
      };
    },
  }
);

const WithReviews = () => (
  <Stubbed user={{ ...coach(), profileImage: withPhoto() }} listings={sessions} reviews={reviews} />
);
const NewCoach = () => (
  <Stubbed
    user={coach({}, { personality_identifier: ['single-parent', 'adhd'] })}
    listings={sessions.slice(0, 2)}
    reviews={[]}
  />
);
const OneReview = () => (
  <Stubbed user={coach()} listings={sessions.slice(0, 1)} reviews={reviews.slice(0, 1)} />
);
const NoSessions = () => <Stubbed user={coach()} listings={[]} reviews={reviews.slice(0, 3)} />;
const OwnProfile = () => (
  <Stubbed
    user={coach()}
    listings={sessions}
    reviews={[]}
    isOwnProfile
    currentUser={createCurrentUser('example-coach')}
  />
);

export const WithReviewsAndPhoto = { component: WithReviews, props: {}, group: 'coach profile' };
export const NewCoachNoReviews = { component: NewCoach, props: {}, group: 'coach profile' };
export const OneReviewNoScore = { component: OneReview, props: {}, group: 'coach profile' };
export const NoBookableSessions = { component: NoSessions, props: {}, group: 'coach profile' };
export const OwnProfileCopyLink = { component: OwnProfile, props: {}, group: 'coach profile' };
