import React from 'react';
import '@testing-library/jest-dom';

import { createUser, createListing, createReview, createCurrentUser } from '../../../util/testData';
import { types as sdkTypes } from '../../../util/sdkLoader';
import {
  renderWithProviders as render,
  testingLibrary,
  getRouteConfiguration,
  getHostedConfiguration,
} from '../../../util/testHelpers';
import enMessages from '../../../translations/en.json';

import CoachProfile from './CoachProfile';
import SessionCard, { cardPrice } from '../../../components/SessionCard/SessionCard';

jest.mock('../../../util/api', () => ({
  ...jest.requireActual('../../../util/api'),
  nylasAvailability: jest.fn(() => Promise.resolve({ slots: [], connected: true })),
}));

const { screen, within, userEvent } = testingLibrary;

// The jest config resets mocks between tests, so the availability answer is set again for each.
beforeEach(() => {
  require('../../../util/api').nylasAvailability.mockResolvedValue({ slots: [], connected: true });
});
const { Money } = sdkTypes;
const messages = enMessages;
const hostedConfig = getHostedConfiguration();
const routeConfiguration = getRouteConfiguration(hostedConfig.layout);

const userFields = [
  {
    key: 'personality_identifier',
    enumOptions: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(o => ({
      option: o,
      label: `Tag ${o}`,
    })),
  },
  {
    key: 'pronouns',
    enumOptions: [
      { option: 'she-her', label: 'she/her' },
      { option: 'they-them', label: 'they/them' },
    ],
  },
  { key: 'location', enumOptions: [{ option: 'uk', label: 'UK' }] },
  { key: 'languages', enumOptions: [{ option: 'english', label: 'English' }] },
];

const coach = (publicData = {}, profile = {}) =>
  createUser('coach-1', {
    profile: {
      firstName: 'Maya',
      lastName: 'Roberts',
      displayName: 'Maya R.',
      abbreviatedName: 'MR',
      bio: 'Twelve years in HR. Now I coach.\n\nSecond paragraph.\n\nThird paragraph.',
      publicData: {
        userType: 'coach',
        pronouns: 'she-her',
        location: 'uk',
        languages: ['english'],
        coachSlug: 'maya-r',
        ...publicData,
      },
      ...profile,
    },
  });

const session = (id, publicData = {}, attributes = {}) =>
  createListing(id, {
    title: 'Get clear on your next career move, then make it.',
    state: 'published',
    price: new Money(6000, 'USD'),
    publicData: { calendarBookingEnabled: true, ...publicData },
    ...attributes,
  });

const review = (id, { rating = 5, type = 'ofProvider' } = {}) =>
  createReview(
    id,
    { rating, content: `Review ${id}`, type, createdAt: new Date(Date.UTC(2026, 9, 12)) },
    { author: createUser(`r-${id}`, { profile: { displayName: 'Priya L.' } }) }
  );

const renderProfile = (props = {}) =>
  render(
    <CoachProfile
      user={coach()}
      listings={[session('s1')]}
      reviews={[]}
      currentUser={null}
      isOwnProfile={false}
      scrollingDisabled={false}
      userFields={userFields}
      {...props}
    />,
    { messages, routeConfiguration }
  );

describe('a new coach: no reviews yet', () => {
  it('shows "New to Revie", and no reviews section', () => {
    renderProfile();
    expect(screen.getByTestId('new-badge')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-reviews')).not.toBeInTheDocument();
    expect(screen.queryByTestId('rating-badge')).not.toBeInTheDocument();
  });

  it('puts a hairline above her story (no reviews band above it)', () => {
    const { container } = renderProfile();
    expect(container.querySelector('[class*="hairline"]')).toBeInTheDocument();
  });
});

describe('the review score rule: only from three reviews', () => {
  it('one or two reviews: a count in the badge, the cards, no average anywhere', () => {
    renderProfile({ reviews: [review('a'), review('b')] });
    expect(screen.getByTestId('rating-badge')).toHaveTextContent('2 reviews');
    expect(screen.getByTestId('rating-badge')).not.toHaveTextContent('·');
    expect(screen.getByTestId('profile-reviews')).toBeInTheDocument();
    expect(screen.queryByTestId('reviews-average')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('review-card')).toHaveLength(2);
  });

  it('three reviews: the average in the badge and beside the heading', () => {
    renderProfile({
      reviews: [review('a', { rating: 5 }), review('b', { rating: 5 }), review('c', { rating: 4 })],
    });
    expect(screen.getByTestId('rating-badge')).toHaveTextContent('4.7 · 3 reviews');
    expect(screen.getByTestId('reviews-average')).toHaveTextContent('4.7');
  });

  it("counts clients' reviews of her only: her own reviews of clients are not shown or counted", () => {
    renderProfile({
      reviews: [
        review('a'),
        review('b'),
        review('c', { type: 'ofCustomer' }),
        review('d', { type: 'ofCustomer' }),
      ],
    });
    expect(screen.getByTestId('rating-badge')).toHaveTextContent('2 reviews');
    expect(screen.getAllByTestId('review-card')).toHaveLength(2);
  });

  it('only her own reviews of clients: the section is hidden, as with none', () => {
    renderProfile({ reviews: [review('c', { type: 'ofCustomer' })] });
    expect(screen.queryByTestId('profile-reviews')).not.toBeInTheDocument();
    expect(screen.getByTestId('new-badge')).toBeInTheDocument();
  });

  it('shows the three newest and the rest behind "See all N reviews"', async () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map(id => review(id));
    renderProfile({ reviews: many });
    expect(screen.getAllByTestId('review-card')).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'See all 5 reviews' }));
    expect(screen.getAllByTestId('review-card')).toHaveLength(5);
  });
});

describe('a coach with no bookable session', () => {
  it('hides the sessions section and the hero\'s "See sessions" button', () => {
    renderProfile({ listings: [] });
    expect(screen.queryByTestId('profile-sessions')).not.toBeInTheDocument();
    expect(screen.queryByTestId('see-sessions')).not.toBeInTheDocument();
  });

  it('a session that is not open for calendar booking gets no card', () => {
    renderProfile({ listings: [session('s1', { calendarBookingEnabled: false })] });
    expect(screen.queryByTestId('profile-sessions')).not.toBeInTheDocument();
    expect(screen.queryByTestId('see-sessions')).not.toBeInTheDocument();
  });

  it('with one, shows the section, one card and the button', () => {
    renderProfile();
    expect(screen.getByTestId('profile-sessions')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /See times/ })).toHaveLength(1);
    expect(screen.getByTestId('see-sessions')).toHaveTextContent('See Maya’s sessions');
  });
});

describe('the hero', () => {
  it('floats at most six lived-experience tags', () => {
    renderProfile({
      user: coach({ personality_identifier: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] }),
    });
    expect(within(screen.getByTestId('profile-tags')).getAllByRole('listitem')).toHaveLength(6);
  });

  it('the intro is the first sentence of her bio', () => {
    renderProfile();
    expect(screen.getByTestId('profile-intro')).toHaveTextContent('Twelve years in HR.');
    expect(screen.getByTestId('profile-intro')).not.toHaveTextContent('Now I coach');
  });
});

describe('pronouns throughout', () => {
  it('she/her: "How she coaches", "Ask her first"', () => {
    renderProfile({ user: coach({ communication_style: ['direct'] }) });
    expect(
      screen.getByRole('heading', { name: /Not sure she’s the one\? Ask her first\./ })
    ).toBeInTheDocument();
  });

  it('none set: "they"', () => {
    renderProfile({ user: coach({ pronouns: undefined }), reviews: [review('a')] });
    expect(
      screen.getByRole('heading', { name: /Not sure they’re the one\? Ask them first\./ })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What their clients say\./ })).toBeInTheDocument();
  });
});

describe('her story', () => {
  it('shows the first two paragraphs and the rest behind "Read Maya’s story"', async () => {
    renderProfile();
    const bio = screen.getByTestId('profile-bio');
    expect(within(bio).getAllByText(/paragraph|Twelve/)).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: /Read Maya’s story/ }));
    expect(within(screen.getByTestId('profile-bio')).getAllByText(/paragraph|Twelve/)).toHaveLength(
      3
    );
  });

  it('shows no quote card without a quote', () => {
    renderProfile();
    expect(screen.queryByTestId('profile-quote')).not.toBeInTheDocument();
    renderProfile({ user: coach({ clients_love: 'I listen, then I push.' }) });
    expect(screen.getByTestId('profile-quote')).toBeInTheDocument();
  });
});

describe('her own profile', () => {
  const own = { isOwnProfile: true, currentUser: createCurrentUser('coach-1') };

  it('shows "Copy your link" and no Message buttons or "Ask her first" band', () => {
    renderProfile(own);
    expect(screen.getByRole('button', { name: 'Copy your link' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Message Maya/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId('profile-ask')).not.toBeInTheDocument();
  });

  it('no "Copy your link" until her readable address exists', () => {
    renderProfile({ ...own, user: coach({ coachSlug: undefined }) });
    expect(screen.queryByRole('button', { name: 'Copy your link' })).not.toBeInTheDocument();
  });

  it('a visitor gets Message buttons and no Copy link', () => {
    renderProfile();
    expect(screen.getAllByRole('button', { name: 'Message Maya' })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Copy your link' })).not.toBeInTheDocument();
  });
});

describe('SessionCard', () => {
  const renderCard = listing =>
    render(<SessionCard listing={listing} />, { messages, routeConfiguration });

  it('prices several lengths "from" the cheapest and shows a chip for each', () => {
    const listing = session('s1', {
      priceVariants: [
        { name: '30', bookingLengthInMinutes: 30, priceInSubunits: 6000 },
        { name: '60', bookingLengthInMinutes: 60, priceInSubunits: 11000 },
      ],
    });
    renderCard(listing);
    expect(screen.getByTestId('session-card-price')).toHaveTextContent('from $60');
    expect(within(screen.getByTestId('session-card-lengths')).getAllByText(/min$/)).toHaveLength(2);
  });

  it('one length: the exact price', () => {
    renderCard(
      session('s1', {
        priceVariants: [{ name: '60', bookingLengthInMinutes: 60, priceInSubunits: 11000 }],
      })
    );
    expect(screen.getByTestId('session-card-price')).toHaveTextContent(/^\$110$/);
  });

  it('shows what you leave with, and links to the readable address when it has one', () => {
    renderCard(
      session('s1', {
        outcome_1: 'One decision made',
        coachSlug: 'maya-r',
        sessionSlug: 'career-move',
      })
    );
    expect(screen.getByTestId('session-card-outcome')).toHaveTextContent('One decision made');
    expect(screen.getByRole('link', { name: /See times/ })).toHaveAttribute(
      'href',
      '/coach/maya-r/career-move'
    );
  });

  it('leaves out "you leave with" without an outcome, and links to the old address without slugs', () => {
    renderCard(session('s1'));
    expect(screen.queryByTestId('session-card-outcome')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /See times/ }).getAttribute('href')).toMatch(/^\/l\//);
  });

  it('cardPrice: from only when prices differ', () => {
    const l = (variants, amount = 5000) => ({
      attributes: { price: { amount, currency: 'USD' }, publicData: { priceVariants: variants } },
    });
    expect(cardPrice(l([{ priceInSubunits: 6000 }, { priceInSubunits: 6000 }]))).toEqual({
      amount: 6000,
      currency: 'USD',
      isFrom: false,
    });
    expect(cardPrice(l([{ priceInSubunits: 6000 }, { priceInSubunits: 9000 }])).isFrom).toBe(true);
    expect(cardPrice(l([]))).toEqual({ amount: 5000, currency: 'USD', isFrom: false });
  });
});
