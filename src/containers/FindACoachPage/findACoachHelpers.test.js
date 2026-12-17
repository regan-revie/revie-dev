import { buildFixture } from './FindACoachPage.fixture';
import {
  bestFitSession,
  toggleGoal,
  experienceChipDisabled,
  featuredCoaches,
  filtersToSearch,
  groupByCoach,
  headlineKey,
  isFirstVisit,
  matchCoaches,
  parseFilters,
  priceBounds,
  resolveResults,
  secondaryFilterCount,
} from './findACoachHelpers';

const NOW = Date.parse('2026-12-02T10:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const fixture = () => buildFixture({ now: NOW });
const names = results => results.map(r => r.coach.author.attributes.profile.displayName);
const ids = listings => listings.map(l => l.id.uuid);

describe('groupByCoach()', () => {
  it('makes one entry per coach, her sessions together, in the order coaches first appear', () => {
    const { listings } = fixture();
    const coaches = groupByCoach(listings);
    expect(coaches.map(c => c.id)).toEqual(['maya-r', 'leah-m', 'dana-k', 'priya-s', 'sam-t']);
    expect(ids(coaches[0].sessions)).toEqual(['maya-career-move', 'maya-raise', 'maya-say-no']);
    expect(ids(coaches[2].sessions)).toEqual(['dana-job-or-industry', 'dana-interviews']);
  });

  it('leaves out coaches with nothing bookable: drafts and calendar-less sessions', () => {
    const { listings } = fixture();
    const closed = listings.map(l => {
      const data = l.attributes.publicData;
      if (l.author.id.uuid === 'leah-m') {
        return {
          ...l,
          attributes: { ...l.attributes, publicData: { ...data, calendarBookingEnabled: false } },
        };
      }
      if (l.author.id.uuid === 'sam-t') {
        return { ...l, attributes: { ...l.attributes, state: 'draft' } };
      }
      return l;
    });
    expect(groupByCoach(closed).map(c => c.id)).toEqual(['maya-r', 'dana-k', 'priya-s']);
  });

  it('ignores a session whose author did not come with it', () => {
    const { listings } = fixture();
    expect(groupByCoach([{ ...listings[0], author: undefined }])).toEqual([]);
  });
});

describe('bestFitSession()', () => {
  const { listings, nextAvailable } = fixture();
  const maya = groupByCoach(listings)[0].sessions;

  it('is the session with the soonest free time', () => {
    expect(bestFitSession(maya, nextAvailable).id.uuid).toBe('maya-say-no'); // 2 days, vs 3 and 6
    expect(bestFitSession(maya.slice(0, 2), nextAvailable).id.uuid).toBe('maya-career-move');
  });

  it('puts a session with no known free time after every one that has one', () => {
    const dana = groupByCoach(listings)[2].sessions;
    expect(bestFitSession(dana, nextAvailable).id.uuid).toBe('dana-job-or-industry');
    const flipped = { 'dana-job-or-industry': null, 'dana-interviews': NOW + DAY };
    expect(bestFitSession(dana, flipped).id.uuid).toBe('dana-interviews');
  });

  it('with no dates at all falls back to the cheaper session, then the first', () => {
    // maya-career-move is "from $60", the others $110 and $90
    expect(bestFitSession(maya, {}).id.uuid).toBe('maya-career-move');
    expect(bestFitSession(maya, null).id.uuid).toBe('maya-career-move');
  });

  it('is null with no sessions', () => {
    expect(bestFitSession([], {})).toBeNull();
  });
});

describe('matchCoaches()', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();
  const run = (search, options = { nextAvailable, nowMs: NOW }) =>
    matchCoaches(coaches, parseFilters(search), options);

  it('with a goal, gives coaches with a session in it, and the best fit is in that goal', () => {
    const results = run('?goal=confidence');
    expect(names(results)).toEqual(['Maya R.', 'Dana K.']);
    expect(results[0].best.id.uuid).toBe('maya-say-no');
    expect(results[1].best.id.uuid).toBe('dana-interviews'); // her only confidence session, no date
  });

  it('picks the soonest session within the chosen goal, not across all her sessions', () => {
    const maya = run('?goal=career').find(r => r.coach.id === 'maya-r');
    // maya-say-no is sooner overall, but it is a confidence session
    expect(maya.best.id.uuid).toBe('maya-career-move');
    expect(ids(maya.others)).toEqual(['maya-raise', 'maya-say-no']); // her other sessions, any goal
  });

  it('"Not sure yet" gives everyone', () => {
    expect(run('?goal=any')).toHaveLength(5);
  });

  it('experience picks need any one of them, and coaches with more of the picks come first', () => {
    const results = run('?goal=career&with=caregiver,queer,adhd');
    // Maya: caregiver + adhd, Dana: queer + adhd, Priya: caregiver + adhd, Leah: adhd only
    expect(names(results)).toEqual(['Priya S.', 'Maya R.', 'Dana K.', 'Leah M.']);
    expect(results[3].matchedPicks).toEqual(['adhd']);
  });

  it('experience alone works without a goal', () => {
    expect(names(run('?with=perimenopause', { nowMs: NOW }))).toEqual(['Sam T.']);
  });

  it('applies language, place, style and price to sessions', () => {
    const only = search => names(run(search, { nowMs: NOW }));
    expect(only('?language=french')).toEqual(['Dana K.']);
    expect(only('?where=uk')).toEqual(['Maya R.']);
    expect(only('?style=empathetic')).toEqual(['Leah M.', 'Sam T.']);
    expect(only('?min=100')).toEqual(['Maya R.', 'Leah M.', 'Priya S.', 'Sam T.']);
    expect(only('?max=55')).toEqual(['Dana K.']); // Dana's $55 is the only session at or under 55
  });

  it('"available this week" keeps coaches free in the next 7 days, once the dates are known', () => {
    const week = '?goal=career&available=week';
    expect(names(run(week))).toEqual(['Priya S.', 'Maya R.', 'Dana K.']); // Leah is free in 9 days
    // While the dates are still loading nothing is dropped.
    expect(run(week, { nextAvailable: null, nowMs: NOW })).toHaveLength(4);
  });
});

describe('experienceChipDisabled() (greyed chips)', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();
  const options = { nextAvailable, nowMs: NOW };
  const disabled = (key, search) =>
    experienceChipDisabled(key, coaches, parseFilters(search), options);

  it('greys a chip no coach has for the chosen goal', () => {
    expect(disabled('perimenopause', '?goal=career')).toBe(true); // Sam: relationships only
    expect(disabled('disabled', '?goal=career')).toBe(true); // nobody
    expect(disabled('adhd', '?goal=career')).toBe(false);
  });

  it('the same chip is open under another goal, and under "Not sure yet" or no goal', () => {
    expect(disabled('perimenopause', '?goal=relationships')).toBe(false);
    expect(disabled('perimenopause', '?goal=any')).toBe(false);
    expect(disabled('perimenopause', '')).toBe(false);
  });

  it('counts only coaches with a bookable session in that goal', () => {
    // Dana is queer and has a confidence session; nobody has a parenthood session
    expect(disabled('queer', '?goal=confidence')).toBe(false);
    expect(disabled('queer', '?goal=parenthood')).toBe(true);
  });

  it('never greys a chip that is already on, so it can be turned off', () => {
    expect(disabled('disabled', '?goal=career&with=disabled')).toBe(false);
  });

  it('does not let the other picked chips decide', () => {
    // With "perimenopause" on there is nobody left in career, but "adhd" is still tappable.
    expect(disabled('adhd', '?goal=career&with=perimenopause')).toBe(false);
  });
});

describe('resolveResults()', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();
  const resolve = search =>
    resolveResults(coaches, parseFilters(search), { nextAvailable, nowMs: NOW });

  it('shows no "other coaches" with three or more results', () => {
    const r = resolve('?goal=career');
    expect(r.results).toHaveLength(4);
    expect(r.fewerThan3).toBe(false);
    expect(r.others).toEqual([]);
  });

  it('with fewer than three, adds other coaches who are not already shown', () => {
    const r = resolve('?goal=confidence'); // Maya and Dana
    expect(names(r.results)).toEqual(['Maya R.', 'Dana K.']);
    expect(r.fewerThan3).toBe(true);
    expect(names(r.others)).toEqual(['Priya S.', 'Leah M.', 'Sam T.']);
  });

  it('suggests at most three, and none of the ones already shown', () => {
    const r = resolve('?goal=relationships'); // Sam only
    expect(names(r.results)).toEqual(['Sam T.']);
    expect(r.others).toHaveLength(3);
    expect(names(r.others)).not.toContain('Sam T.');
  });

  it('with no match at all, still suggests coaches', () => {
    const r = resolve('?goal=parenthood');
    expect(r.results).toEqual([]);
    expect(r.notice).toBe(false);
    expect(r.others).toHaveLength(3);
  });

  it('when the experience picked matches nobody in the goal, says so and shows the goal without it', () => {
    const r = resolve('?goal=career&with=perimenopause');
    expect(r.notice).toBe(true);
    expect(names(r.results)).toEqual(['Priya S.', 'Maya R.', 'Dana K.', 'Leah M.']);
  });
});

describe('featuredCoaches() (first visit)', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();

  it('is pending until the server has said when sessions are free', () => {
    expect(featuredCoaches(coaches, null, NOW)).toEqual({ pending: true, results: [] });
  });

  it('shows up to four coaches free this week, the soonest first', () => {
    const { pending, results } = featuredCoaches(coaches, nextAvailable, NOW);
    expect(pending).toBe(false);
    // Priya 1 day, Maya 2 days (her soonest is maya-say-no), Dana 4 days; Leah (9) and Sam (12) are not
    expect(names(results)).toEqual(['Priya S.', 'Maya R.', 'Dana K.']);
  });

  it('is empty, not pending, when nobody is known to be free (the page then shows a few anyway)', () => {
    expect(featuredCoaches(coaches, {}, NOW)).toEqual({ pending: false, results: [] });
  });
});

describe('the address', () => {
  it('reads goal, experience and the more-filters', () => {
    const search =
      '?goal=career&with=adhd,caregiver&available=week&language=english&where=uk,us&style=direct&min=60&max=250';
    expect(parseFilters(search)).toEqual({
      goals: ['career'],
      experience: ['adhd', 'caregiver'],
      availableThisWeek: true,
      languages: ['english'],
      places: ['uk', 'us'],
      styles: ['direct'],
      minPrice: 60,
      maxPrice: 250,
    });
  });

  it('opens a mangled link as far as it makes sense', () => {
    const f = parseFilters(
      '?goal=nonsense&with=adhd,bogus,,caregiver&min=abc&max=-4&available=yes'
    );
    expect(f.goals).toEqual([]);
    expect(f.experience).toEqual(['adhd', 'caregiver']);
    expect(f.minPrice).toBeNull();
    expect(f.maxPrice).toBeNull();
    expect(f.availableThisWeek).toBe(false);
  });

  it('writes what it read, so a shared link opens the same page', () => {
    const search =
      '?goal=career&with=adhd,caregiver&available=week&language=english&where=uk&style=direct&min=60&max=250';
    expect(filtersToSearch(parseFilters(search))).toBe(search);
  });

  it('writes nothing for the first visit', () => {
    expect(filtersToSearch(parseFilters(''))).toBe('');
    expect(isFirstVisit(parseFilters(''))).toBe(true);
    expect(isFirstVisit(parseFilters('?goal=any'))).toBe(false);
    expect(isFirstVisit(parseFilters('?with=adhd'))).toBe(false);
    expect(isFirstVisit(parseFilters('?language=english'))).toBe(false);
  });

  it('counts the more-filters in use', () => {
    expect(secondaryFilterCount(parseFilters('?goal=career&with=adhd'))).toBe(0);
    expect(secondaryFilterCount(parseFilters('?available=week&language=english&min=60'))).toBe(3);
  });
});

describe('headlineKey()', () => {
  it('follows what is chosen', () => {
    expect(headlineKey(parseFilters(''))).toEqual({ kind: 'featured' });
    expect(headlineKey(parseFilters('?goal=career'))).toEqual({ kind: 'goal', goalKey: 'career' });
    expect(headlineKey(parseFilters('?goal=career&with=adhd')).kind).toBe('goal');
    expect(headlineKey(parseFilters('?with=adhd'))).toEqual({ kind: 'experience' });
    expect(headlineKey(parseFilters('?goal=any&with=adhd'))).toEqual({ kind: 'experience' });
    expect(headlineKey(parseFilters('?goal=any'))).toEqual({ kind: 'any' });
  });
});

describe('priceBounds()', () => {
  it("spans the sessions' lowest prices, in whole dollars", () => {
    expect(priceBounds(groupByCoach(fixture().listings))).toEqual({ min: 55, max: 130 });
  });
  it('is zero with no sessions', () => {
    expect(priceBounds([])).toEqual({ min: 0, max: 0 });
  });
});

describe('goals are pick-any', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();
  const run = search => matchCoaches(coaches, parseFilters(search), { nextAvailable, nowMs: NOW });

  it('reads one or several goals, and an old single-goal link still works', () => {
    expect(parseFilters('?goal=career').goals).toEqual(['career']);
    expect(parseFilters('?goal=career,wlb').goals).toEqual(['career', 'wlb']);
    expect(parseFilters('?goal=career,career,bogus,wlb').goals).toEqual(['career', 'wlb']);
    expect(parseFilters('?goal=any').goals).toEqual(['any']);
  });

  it('"Not sure yet" is never on together with a goal', () => {
    expect(parseFilters('?goal=any,career').goals).toEqual(['career']);
    expect(toggleGoal([], 'any')).toEqual(['any']);
    expect(toggleGoal(['any'], 'any')).toEqual([]);
    expect(toggleGoal(['career', 'wlb'], 'any')).toEqual(['any']);
    expect(toggleGoal(['any'], 'career')).toEqual(['career']);
    expect(toggleGoal(['career'], 'wlb')).toEqual(['career', 'wlb']);
    expect(toggleGoal(['career', 'wlb'], 'career')).toEqual(['wlb']);
  });

  it('writes several goals, commas readable, and a single one as before', () => {
    expect(filtersToSearch(parseFilters('?goal=career,confidence&with=adhd'))).toBe(
      '?goal=career,confidence&with=adhd'
    );
    expect(filtersToSearch(parseFilters('?goal=career'))).toBe('?goal=career');
    expect(filtersToSearch(parseFilters('?goal=any'))).toBe('?goal=any');
  });

  it('is not a first visit once any goal is picked', () => {
    expect(isFirstVisit(parseFilters('?goal=career,confidence'))).toBe(false);
  });

  it('a coach shows if any of her sessions is in any picked goal', () => {
    // career: Maya, Leah, Dana, Priya. relationships: Sam. confidence: Maya, Dana.
    expect(names(run('?goal=relationships,confidence')).sort()).toEqual([
      'Dana K.',
      'Maya R.',
      'Sam T.',
    ]);
    expect(names(run('?goal=career,relationships'))).toHaveLength(5);
  });

  it('puts coaches who cover more of the picked goals first, then the existing order', () => {
    // Maya and Dana cover both career and confidence; Leah and Priya only career.
    expect(names(run('?goal=career,confidence'))).toEqual([
      'Maya R.',
      'Dana K.',
      'Priya S.',
      'Leah M.',
    ]);
    // Shared experience still orders coaches who cover the same number of goals.
    expect(names(run('?goal=career,confidence&with=queer'))).toEqual(['Dana K.']);
    expect(names(run('?goal=career,confidence&with=queer,adhd'))[0]).toBe('Dana K.');
  });

  it('"your best fit" is her session in any picked goal with the soonest free time', () => {
    // Maya: career-move 3 days, raise 6 days (career); say-no 2 days (confidence)
    const mayaOf = search => run(search).find(r => r.coach.id === 'maya-r');
    expect(mayaOf('?goal=career').best.id.uuid).toBe('maya-career-move');
    expect(mayaOf('?goal=career,confidence').best.id.uuid).toBe('maya-say-no');
    expect(mayaOf('?goal=career,confidence').goalsCovered).toBe(2);
  });

  it('greys an experience chip only when no coach has it for any of the picked goals together', () => {
    const options = { nextAvailable, nowMs: NOW };
    const disabled = (key, search) =>
      experienceChipDisabled(key, coaches, parseFilters(search), options);
    expect(disabled('perimenopause', '?goal=career')).toBe(true);
    // adding relationships, which Sam covers, opens the chip
    expect(disabled('perimenopause', '?goal=career,relationships')).toBe(false);
    expect(disabled('disabled', '?goal=career,relationships')).toBe(true);
  });

  it('the headline: one goal its own phrase, two or more "grow"', () => {
    expect(headlineKey(parseFilters('?goal=career'))).toEqual({ kind: 'goal', goalKey: 'career' });
    expect(headlineKey(parseFilters('?goal=career,wlb'))).toEqual({ kind: 'any' });
    expect(headlineKey(parseFilters('?goal=career,wlb&with=adhd'))).toEqual({ kind: 'any' });
  });
});

describe('the last sort key: soonest free time', () => {
  const coaches = groupByCoach(fixture().listings);
  const { nextAvailable } = fixture();
  const run = (search, dates = nextAvailable) =>
    names(matchCoaches(coaches, parseFilters(search), { nextAvailable: dates, nowMs: NOW }));

  it('puts the coach whose best-fit session is free soonest first', () => {
    // career: Priya 1 day, Maya 3, Dana 4, Leah 9
    expect(run('?goal=career')).toEqual(['Priya S.', 'Maya R.', 'Dana K.', 'Leah M.']);
  });

  it('puts coaches with no free time after every coach who has some', () => {
    const dates = {
      ...nextAvailable,
      'priya-90-days': null,
      'maya-career-move': null,
      'maya-raise': null,
    };
    // Maya and Priya both have none now: they go last, in listing order
    expect(run('?goal=career', dates)).toEqual(['Dana K.', 'Leah M.', 'Maya R.', 'Priya S.']);
  });

  it('keeps listing order among coaches with the same time, and when nothing is known', () => {
    const same = {
      'maya-career-move': NOW + DAY,
      'leah-portfolio': NOW + DAY,
      'dana-job-or-industry': NOW + DAY,
      'priya-90-days': NOW + DAY,
    };
    expect(run('?goal=career', same)).toEqual(['Maya R.', 'Leah M.', 'Dana K.', 'Priya S.']);
    expect(run('?goal=career', null)).toEqual(['Maya R.', 'Leah M.', 'Dana K.', 'Priya S.']);
  });

  it('only breaks ties: goals covered and experience matches still come first', () => {
    // Priya is free first, but Maya and Dana cover both goals
    expect(run('?goal=career,confidence').slice(0, 2)).toEqual(['Maya R.', 'Dana K.']);
    // Dana has two of the picks and Leah one: Dana stays first although Leah is free much sooner
    const dates = {
      ...nextAvailable,
      'leah-portfolio': NOW + 1000,
      'dana-job-or-industry': NOW + 30 * DAY,
    };
    expect(run('?goal=career&with=queer,adhd', dates).slice(0, 2)).toEqual(['Dana K.', 'Leah M.']);
  });
});
