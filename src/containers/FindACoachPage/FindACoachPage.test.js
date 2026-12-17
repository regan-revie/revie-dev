import React, { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render as plainRender, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import {
  renderWithProviders as render,
  testingLibrary,
  getRouteConfiguration,
  getHostedConfiguration,
} from '../../util/testHelpers';
import enMessages from '../../translations/en.json';

import { FindACoachView, useFiltersInUrl } from './FindACoachPage';
import { buildFixture, fixtureConfig } from './FindACoachPage.fixture';
import { filtersToSearch, parseFilters } from './findACoachHelpers';

const { screen, within, userEvent } = testingLibrary;
const messages = enMessages;
const hostedConfig = getHostedConfiguration();
const routeConfiguration = getRouteConfiguration(hostedConfig.layout);

const NOW = Date.parse('2026-12-02T10:00:00Z');
const fixture = () => buildFixture({ now: NOW });

// The page keeps its filters in state; this is the same thing around the pure view.
const Harness = ({ initial = '', details, listings }) => {
  const f = fixture();
  const [filters, setFilters] = useState(parseFilters(initial));
  return (
    <FindACoachView
      listings={listings || f.listings}
      filters={filters}
      onFilters={setFilters}
      details={details === undefined ? f.details : details}
      config={fixtureConfig}
      nowMs={NOW}
    />
  );
};

const renderPage = props => render(<Harness {...props} />, { messages, routeConfiguration });

// Both the desktop chips and the phone buttons are in the page (CSS shows one); scope to one.
const chips = () => within(screen.getByTestId('band-chips'));
const resultCards = () => within(screen.getByTestId('coach-cards')).getAllByTestId('coach-card');
const cardOf = name => screen.getAllByTestId('coach-card').find(c => within(c).queryByText(name));

describe('the two questions', () => {
  it('start with nothing chosen, and the first visit shows a few coaches free this week', () => {
    renderPage();
    expect(chips().getByRole('button', { name: 'Not sure yet' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByTestId('results-headline')).toHaveTextContent(
      'Meet a few of our coaches available this week.'
    );
    // Three coaches are free in the next 7 days in the fixture; Leah (9 days) and Sam (12) are not.
    expect(screen.getAllByTestId('coach-card')).toHaveLength(3);
    expect(screen.getByText(/Pick what you want to work on above/)).toBeInTheDocument();
  });

  it('either one works alone: a goal on its own, then experience on its own', async () => {
    renderPage();
    await userEvent.click(chips().getByRole('button', { name: 'Speak up with confidence' }));
    expect(screen.getByTestId('results-headline')).toHaveTextContent('2 coaches ready to help you');
    expect(resultCards()).toHaveLength(2);
  });

  it('experience alone gives "who\'ve been in your shoes"', async () => {
    renderPage();
    await userEvent.click(chips().getByRole('button', { name: 'Perimenopause / menopause' }));
    expect(screen.getByTestId('results-headline')).toHaveTextContent(
      "1 coach who've been in your shoes."
    );
    expect(resultCards()).toHaveLength(1);
    expect(within(resultCards()[0]).getByText('Sam T.')).toBeInTheDocument();
  });

  it('"Not sure yet" shows everyone', async () => {
    renderPage();
    await userEvent.click(chips().getByRole('button', { name: 'Not sure yet' }));
    expect(screen.getAllByTestId('coach-card')).toHaveLength(5);
  });

  it('goals are pick-any: tapping toggles, and "Not sure yet" clears them', async () => {
    renderPage();
    await userEvent.click(chips().getByRole('button', { name: 'Grow my career' }));
    await userEvent.click(chips().getByRole('button', { name: 'Speak up with confidence' }));
    expect(chips().getByRole('button', { name: 'Grow my career' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(chips().getByRole('button', { name: 'Speak up with confidence' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByTestId('results-headline')).toHaveTextContent(
      '4 coaches ready to help you grow.'
    );
    // Maya and Dana cover both goals, so they come first
    expect(within(resultCards()[0]).getByText('Maya R.')).toBeInTheDocument();
    expect(within(resultCards()[1]).getByText('Dana K.')).toBeInTheDocument();

    await userEvent.click(chips().getByRole('button', { name: 'Not sure yet' }));
    expect(chips().getByRole('button', { name: 'Not sure yet' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(chips().getByRole('button', { name: 'Grow my career' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(resultCards()).toHaveLength(5);

    // tapping a goal turns "Not sure yet" off
    await userEvent.click(chips().getByRole('button', { name: 'Grow my career' }));
    expect(chips().getByRole('button', { name: 'Not sure yet' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    // and tapping it again turns the goal off
    await userEvent.click(chips().getByRole('button', { name: 'Grow my career' }));
    expect(chips().getByRole('button', { name: 'Grow my career' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('one goal reads with its own phrase; two or more with "grow"', async () => {
    renderPage({ initial: '?goal=wlb' });
    expect(screen.getByTestId('results-headline')).toHaveTextContent(
      'ready to help you balance work and life.'
    );
    await userEvent.click(chips().getByRole('button', { name: 'Grow my career' }));
    expect(screen.getByTestId('results-headline')).toHaveTextContent('ready to help you grow.');
  });

  it('says "1 coach" in every headline variant', () => {
    const one = fixture().listings.filter(l => l.author.id.uuid === 'sam-t');
    const view = initial => {
      const { unmount } = renderPage({ initial, listings: one });
      const text = screen.getByTestId('results-headline').textContent;
      unmount();
      return text;
    };
    expect(view('?goal=relationships')).toMatch(/^1 coach ready to help you/);
    expect(view('?goal=relationships,wlb')).toMatch(/^1 coach ready to help you grow\./);
    expect(view('?goal=any')).toMatch(/^1 coach ready to help you grow\./);
    expect(view('?with=perimenopause')).toMatch(/^1 coach who've been in your shoes\./);
  });

  it('on a phone the "Work on" button names one goal, and counts more', async () => {
    renderPage({ initial: '?goal=career' });
    const phone = () => within(screen.getByTestId('band-buttons'));
    expect(phone().getByRole('button', { name: /Grow my career/ })).toBeInTheDocument();
    await userEvent.click(phone().getByRole('button', { name: /Grow my career/ }));
    const sheet = within(screen.getByRole('dialog'));
    await userEvent.click(sheet.getByRole('button', { name: 'Speak up with confidence' }));
    // the sheet stays open for more picks
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(sheet.getByRole('button', { name: 'Done' }));
    expect(phone().getByRole('button', { name: /2 goals/ })).toBeInTheDocument();
  });

  it('the hint says "Pick any."', () => {
    renderPage();
    expect(chips().getAllByText('Pick any.')).toHaveLength(1);
    expect(screen.getByText(/Someone who's been in your shoes. Pick any./)).toBeInTheDocument();
  });

  it('picking the same experience again turns it off', async () => {
    renderPage({ initial: '?goal=career&with=adhd' });
    expect(chips().getByRole('button', { name: 'ADHD' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chips().getByRole('button', { name: 'ADHD' }));
    expect(chips().getByRole('button', { name: 'ADHD' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('greyed chips', () => {
  it('a lived-experience chip no coach has for the chosen goal is disabled and cannot be tapped', async () => {
    renderPage({ initial: '?goal=career' });
    const chip = chips().getByRole('button', { name: 'Perimenopause / menopause' });
    expect(chip).toBeDisabled();
    await userEvent.click(chip);
    expect(screen.getAllByTestId('coach-card')).toHaveLength(4); // unchanged
    expect(chips().getByRole('button', { name: 'ADHD' })).toBeEnabled();
  });

  it('opens again under a goal where a coach has it', async () => {
    renderPage({ initial: '?goal=career' });
    await userEvent.click(chips().getByRole('button', { name: 'Improve my relationships' }));
    expect(chips().getByRole('button', { name: 'Perimenopause / menopause' })).toBeEnabled();
  });
});

describe('the cards', () => {
  it('one card per coach, even with several matching sessions, with her best fit in the goal', () => {
    renderPage({ initial: '?goal=career' });
    expect(screen.getAllByTestId('coach-card')).toHaveLength(4);
    const maya = cardOf('Maya R.');
    expect(within(maya).getByTestId('coach-card-best-fit')).toHaveTextContent(
      'Get clear on your next career move'
    );
    expect(within(maya).getByTestId('coach-card-price')).toHaveTextContent('From $60');
    expect(within(maya).getByTestId('coach-card-next')).toHaveTextContent(/Next available/);
    expect(
      within(maya).getByRole('button', { name: /2 more sessions from Maya/ })
    ).toBeInTheDocument();
    expect(within(maya).getByRole('link', { name: 'See times' })).toHaveAttribute(
      'href',
      '/coach/maya-r/maya-career-move'
    );
    expect(within(maya).getByRole('link', { name: /See Maya's profile/ })).toHaveAttribute(
      'href',
      '/coach/maya-r'
    );
  });

  it("the client's picks come first on a card, with a tick, and are the only ones marked", () => {
    renderPage({ initial: '?goal=career&with=caregiver' });
    const tags = within(within(cardOf('Maya R.')).getByTestId('coach-card-tags'));
    const items = tags.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Caregiver');
    expect(items[0]).toHaveTextContent('(matches your choice)');
    expect(items[1]).not.toHaveTextContent('(matches your choice)');
  });

  it('shows the score only from three reviews, a count below that, "New to Revie" with none', () => {
    renderPage({ initial: '?goal=any' });
    expect(within(cardOf('Maya R.')).getByTestId('coach-card-trust')).toHaveTextContent('4.9');
    expect(within(cardOf('Dana K.')).getByTestId('coach-card-trust')).toHaveTextContent('5.0');
    expect(within(cardOf('Sam T.')).getByTestId('coach-card-trust')).toHaveTextContent('3 reviews'); // three is enough
    const priya = within(cardOf('Priya S.')).getByTestId('coach-card-trust');
    expect(priya).toHaveTextContent('2 reviews');
    expect(priya).not.toHaveTextContent(/\d\.\d/);
    expect(within(cardOf('Leah M.')).getByTestId('coach-card-trust')).toHaveTextContent(
      'New to Revie'
    );
  });

  it('holds the cards until the server has said when coaches are free, so they never jump', () => {
    renderPage({ initial: '?goal=career', details: null });
    expect(screen.getByText('Finding coaches…')).toBeInTheDocument();
    expect(screen.queryByTestId('coach-card')).not.toBeInTheDocument();
    expect(screen.queryByText('New to Revie')).not.toBeInTheDocument();
  });

  it('shows the cards in listing order, without dates or scores, when the call failed', () => {
    renderPage({
      initial: '?goal=career',
      details: { nextAvailable: {}, ratings: {}, failed: true },
    });
    expect(screen.queryByText('Finding coaches…')).not.toBeInTheDocument();
    expect(resultCards()).toHaveLength(4);
    expect(within(resultCards()[0]).getByText('Maya R.')).toBeInTheDocument(); // listing order
    expect(screen.queryByTestId('coach-card-next')).not.toBeInTheDocument();
    expect(screen.queryByTestId('coach-card-trust')).not.toBeInTheDocument();
  });

  it('orders the cards by soonest free time once it is known', () => {
    renderPage({ initial: '?goal=career' });
    const order = resultCards().map(card => card.querySelector('a[href^="/coach/"]').textContent);
    expect(order).toEqual(['Priya S.', 'Maya R.', 'Dana K.', 'Leah M.']);
  });

  it("opens a coach's other sessions", async () => {
    renderPage({ initial: '?goal=career' });
    const maya = cardOf('Maya R.');
    expect(within(maya).queryByTestId('coach-card-more')).not.toBeInTheDocument();
    await userEvent.click(within(maya).getByRole('button', { name: /2 more sessions from Maya/ }));
    const more = within(within(maya).getByTestId('coach-card-more'));
    expect(more.getByText(/Ask for the raise/)).toBeInTheDocument();
    expect(more.getByText(/Say no at work/)).toBeInTheDocument();
  });
});

describe('fewer than three coaches', () => {
  it('adds "Other coaches you might like" below, without repeating a coach', () => {
    renderPage({ initial: '?goal=confidence' });
    expect(within(screen.getByTestId('coach-cards')).getAllByTestId('coach-card')).toHaveLength(2);
    const other = within(screen.getByTestId('other-coaches'));
    expect(other.getByText(/Other coaches you might like/)).toBeInTheDocument();
    expect(other.getAllByTestId('coach-card')).toHaveLength(3);
    expect(other.queryByText('Maya R.')).not.toBeInTheDocument();
    expect(other.queryByText('Dana K.')).not.toBeInTheDocument();
  });

  it('has no such section with three or more', () => {
    renderPage({ initial: '?goal=career' });
    expect(screen.queryByTestId('other-coaches')).not.toBeInTheDocument();
  });

  it('says so, and still suggests coaches, when nobody matches', () => {
    renderPage({ initial: '?goal=parenthood' });
    expect(screen.getByTestId('no-coaches')).toBeInTheDocument();
    expect(within(screen.getByTestId('other-coaches')).getAllByTestId('coach-card')).toHaveLength(
      3
    );
  });

  it('explains when the experience picked has nobody in that goal, and shows the goal without it', () => {
    renderPage({ initial: '?goal=career&with=perimenopause' });
    expect(screen.getByTestId('no-experience-notice')).toBeInTheDocument();
    expect(screen.getAllByTestId('coach-card')).toHaveLength(4);
  });
});

describe('more filters', () => {
  it('opens a dialog, and "Show N coaches" applies the choices', async () => {
    renderPage({ initial: '?goal=any' });
    await userEvent.click(screen.getByRole('button', { name: /More filters/ }));
    const dialog = within(screen.getByRole('dialog', { name: /More filters/ }));
    await userEvent.click(dialog.getByRole('button', { name: 'French' }));
    await userEvent.click(dialog.getByRole('button', { name: /Show 1 coach/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(resultCards()).toHaveLength(1);
    expect(screen.getByRole('button', { name: /More filters/ })).toHaveTextContent('1');
  });
});

describe('the filters in the address', () => {
  const Probe = () => {
    const [filters, setFilters] = useFiltersInUrl();
    return (
      <>
        <output data-testid="filters">{JSON.stringify(filters)}</output>
        <button onClick={() => setFilters(parseFilters('?goal=career&with=adhd,caregiver'))}>
          pick
        </button>
      </>
    );
  };
  const renderAt = path =>
    plainRender(
      <MemoryRouter initialEntries={[path]}>
        <Probe />
      </MemoryRouter>
    );

  it('starts from the address, so a shared link opens the same page', () => {
    renderAt('/s?goal=career&with=adhd&language=french');
    expect(JSON.parse(screen.getByTestId('filters').textContent)).toMatchObject({
      goals: ['career'],
      experience: ['adhd'],
      languages: ['french'],
    });
  });

  it('writes a choice into the address without going through the router', async () => {
    const spy = jest.spyOn(window.history, 'replaceState');
    renderAt('/s');
    await userEvent.click(screen.getByRole('button', { name: 'pick' }));
    expect(spy).toHaveBeenCalledWith(
      null,
      '',
      expect.stringContaining('?goal=career&with=adhd,caregiver')
    );
    expect(window.location.search).toBe('?goal=career&with=adhd,caregiver');
    expect(filtersToSearch(JSON.parse(screen.getByTestId('filters').textContent))).toBe(
      '?goal=career&with=adhd,caregiver'
    );
    spy.mockRestore();
    act(() => window.history.replaceState(null, '', '/'));
  });
});
