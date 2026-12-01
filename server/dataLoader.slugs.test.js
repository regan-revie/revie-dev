jest.mock('./api/slugs/store', () => ({
  isAvailable: jest.fn(),
  findCoachBySlug: jest.fn(),
  findSessionBySlugs: jest.fn(),
}));
jest.mock('./log', () => ({ error: jest.fn() }));
jest.mock('./api-util/rootURL', () => ({ getRootURL: () => 'http://localhost:3000' }));

const slugStore = require('./api/slugs/store');
const dataLoader = require('./dataLoader');

// A minimal stand-in for the app's own entrypoint: one matched route, a store that records what is
// dispatched to it, and a page loader.
const setup = route => {
  const dispatched = [];
  const store = {
    dispatch: action => {
      dispatched.push(action);
      return typeof action === 'function' ? Promise.resolve() : action;
    },
    getState: () => ({}),
  };
  const appInfo = {
    matchPathname: () => [{ route, params: route.params }],
    configureStore: () => store,
    routeConfiguration: () => [],
    defaultConfig: { appCdnAssets: {}, layout: {} },
    mergeConfig: () => ({ layout: {} }),
    fetchAppAssets: () => () => Promise.resolve({}),
  };
  return { appInfo, dispatched };
};

describe('server-side loading of readable addresses', () => {
  beforeEach(() => slugStore.isAvailable.mockReturnValue(true));

  it('looks the coach slug up in the database and puts the answer in the store before the page loads', async () => {
    slugStore.findCoachBySlug.mockResolvedValue({ userId: 'u1', currentSlug: 'maya-s' });
    const pageThunk = () => Promise.resolve();
    const loadData = jest.fn(() => pageThunk);
    const { appInfo, dispatched } = setup({
      name: 'CoachProfilePage',
      slugKind: 'coach',
      loadData,
      params: { coachSlug: 'maya-r' },
    });
    await dataLoader.loadData('/coach/maya-r', {}, appInfo);

    expect(slugStore.findCoachBySlug).toHaveBeenCalledWith('maya-r');
    const resolved = dispatched.find(a => a.type === 'slugs/resolved');
    expect(resolved.payload).toEqual({
      coach: { 'maya-r': { userId: 'u1', coachSlug: 'maya-s' } },
    });
    // ...and only after that, the page's own loader runs.
    expect(dispatched.indexOf(resolved)).toBeLessThan(dispatched.indexOf(pageThunk));
    expect(loadData).toHaveBeenCalled();
  });

  it('records an unknown slug as null, which the page shows as not found', async () => {
    slugStore.findCoachBySlug.mockResolvedValue(null);
    const { appInfo, dispatched } = setup({
      name: 'CoachProfilePage',
      slugKind: 'coach',
      loadData: () => () => Promise.resolve(),
      params: { coachSlug: 'nobody' },
    });
    await dataLoader.loadData('/coach/nobody', {}, appInfo);
    expect(dispatched.find(a => a.type === 'slugs/resolved').payload).toEqual({
      coach: { nobody: null },
    });
  });

  it('looks a session up by both slugs', async () => {
    slugStore.findSessionBySlugs.mockResolvedValue({
      userId: 'u1',
      listingId: 'l1',
      coachSlug: 'maya-r',
      sessionSlug: 'career',
    });
    const { appInfo, dispatched } = setup({
      name: 'CoachSessionPage',
      slugKind: 'session',
      loadData: () => () => Promise.resolve(),
      params: { coachSlug: 'maya-r', sessionSlug: 'career-old' },
    });
    await dataLoader.loadData('/coach/maya-r/career-old', {}, appInfo);
    expect(slugStore.findSessionBySlugs).toHaveBeenCalledWith('maya-r', 'career-old');
    expect(
      dispatched.find(a => a.type === 'slugs/resolved').payload.session['maya-r/career-old']
    ).toMatchObject({
      listingId: 'l1',
    });
  });

  it('does not touch the database for any other route', async () => {
    const { appInfo } = setup({
      name: 'LandingPage',
      loadData: () => () => Promise.resolve(),
      params: {},
    });
    await dataLoader.loadData('/', {}, appInfo);
    expect(slugStore.findCoachBySlug).not.toHaveBeenCalled();
  });

  it('without a database it records nothing (the browser asks the API once it takes over)', async () => {
    slugStore.isAvailable.mockReturnValue(false);
    const { appInfo, dispatched } = setup({
      name: 'CoachProfilePage',
      slugKind: 'coach',
      loadData: () => () => Promise.resolve(),
      params: { coachSlug: 'maya-r' },
    });
    await dataLoader.loadData('/coach/maya-r', {}, appInfo);
    expect(dispatched.find(a => a && a.type === 'slugs/resolved')).toBeUndefined();
  });
});
