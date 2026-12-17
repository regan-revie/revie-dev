import { configureStore } from '@reduxjs/toolkit';

import reducer, {
  loadData,
  loadSessions,
  sessionsQueryParams,
  PER_PAGE,
  MAX_PAGES,
} from './FindACoachPage.duck';

// The marketplace entities action is a different duck's business; only that it was dispatched matters.
jest.mock('../../ducks/marketplaceData.duck', () => ({
  // A plain function: the jest config resets jest.fn() mocks between tests.
  addMarketplaceEntities: () => ({ type: 'marketplaceData/addEntities' }),
}));

const response = (ids, totalPages = 1) => ({
  data: {
    data: ids.map(id => ({ id: { uuid: id } })),
    meta: { totalItems: ids.length, totalPages },
  },
});

const makeStore = sdk =>
  configureStore({
    reducer: { FindACoachPage: reducer, user: (state = {}) => state },
    middleware: getDefault =>
      getDefault({ thunk: { extraArgument: sdk }, serializableCheck: false }),
  });

describe('Find a coach loads the sessions with one query', () => {
  const config = { accessControl: { marketplace: { private: false } } };

  it('asks for every session, with the author and her photo, in a single call', async () => {
    const sdk = { listings: { query: jest.fn().mockResolvedValue(response(['a', 'b'])) } };
    const store = makeStore(sdk);
    await store.dispatch(loadData({}, '', config));
    expect(sdk.listings.query).toHaveBeenCalledTimes(1);
    const params = sdk.listings.query.mock.calls[0][0];
    expect(params.perPage).toBe(PER_PAGE);
    expect(params.include).toEqual(['author', 'author.profileImage']);
    // No filter is sent: the grouping and every chip happen in the browser.
    expect(Object.keys(params)).not.toEqual(expect.arrayContaining(['pub_categoryLevel1']));
    expect(params).toEqual(sessionsQueryParams(1));
    expect(store.getState().FindACoachPage.sessionIds).toEqual([{ uuid: 'a' }, { uuid: 'b' }]);
  });

  it('does not ask again when the router calls loadData for each chip (the address changes)', async () => {
    const sdk = { listings: { query: jest.fn().mockResolvedValue(response(['a'])) } };
    const store = makeStore(sdk);
    await store.dispatch(loadData({}, '', config));
    await store.dispatch(loadData({}, '?goal=career', config));
    await store.dispatch(loadData({}, '?goal=career&with=adhd', config));
    expect(sdk.listings.query).toHaveBeenCalledTimes(1);
  });

  it('does not start a second request while one is on its way', async () => {
    let finish;
    const sdk = {
      listings: {
        query: jest.fn(() => new Promise(resolve => (finish = () => resolve(response([]))))),
      },
    };
    const store = makeStore(sdk);
    const first = store.dispatch(loadSessions({ config }));
    await store.dispatch(loadSessions({ config }));
    finish();
    await first;
    expect(sdk.listings.query).toHaveBeenCalledTimes(1);
  });

  it('asks again after a failure, and keeps the error for the page to show', async () => {
    const sdk = { listings: { query: jest.fn().mockRejectedValue(new Error('network')) } };
    const store = makeStore(sdk);
    await store.dispatch(loadData({}, '', config));
    expect(store.getState().FindACoachPage.error).toBeTruthy();
    await store.dispatch(loadData({}, '', config));
    expect(sdk.listings.query).toHaveBeenCalledTimes(2);
  });

  it('asks again once the list is older than five minutes', async () => {
    const sdk = { listings: { query: jest.fn().mockResolvedValue(response(['a'])) } };
    const store = makeStore(sdk);
    const now = Date.now();
    const spy = jest.spyOn(Date, 'now');
    spy.mockReturnValue(now);
    await store.dispatch(loadData({}, '', config));
    spy.mockReturnValue(now + 6 * 60 * 1000);
    await store.dispatch(loadData({}, '', config));
    spy.mockRestore();
    expect(sdk.listings.query).toHaveBeenCalledTimes(2);
  });

  it('on a private marketplace asks nothing until the visitor may look', async () => {
    const sdk = { listings: { query: jest.fn().mockResolvedValue(response(['a'])) } };
    const store = makeStore(sdk);
    await store.dispatch(loadData({}, '', { accessControl: { marketplace: { private: true } } }));
    expect(sdk.listings.query).not.toHaveBeenCalled();
  });

  describe('more than one page of sessions', () => {
    const config = { accessControl: { marketplace: { private: false } } };
    const ids = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `s${from + i}`);

    it('reads every page, 100 at a time, so no session is left out', async () => {
      const pages = { 1: ids(1, 100), 2: ids(101, 200), 3: ids(201, 230) };
      const sdk = {
        listings: { query: jest.fn(async params => response(pages[params.page], 3)) },
      };
      const store = makeStore(sdk);
      await store.dispatch(loadData({}, '', config));
      expect(sdk.listings.query).toHaveBeenCalledTimes(3);
      expect(sdk.listings.query.mock.calls.map(([p]) => [p.page, p.perPage])).toEqual([
        [1, 100],
        [2, 100],
        [3, 100],
      ]);
      expect(store.getState().FindACoachPage.sessionIds).toHaveLength(230);
    });

    it('asks for one page when there is one (one query, as before)', async () => {
      const sdk = { listings: { query: jest.fn().mockResolvedValue(response(ids(1, 81), 1)) } };
      const store = makeStore(sdk);
      await store.dispatch(loadData({}, '', config));
      expect(sdk.listings.query).toHaveBeenCalledTimes(1);
    });

    it('lists a session once even if it showed up on two pages', async () => {
      const sdk = {
        listings: {
          query: jest.fn(async params => response(params.page === 1 ? ['a', 'b'] : ['b', 'c'], 2)),
        },
      };
      const store = makeStore(sdk);
      await store.dispatch(loadData({}, '', config));
      expect(store.getState().FindACoachPage.sessionIds.map(id => id.uuid)).toEqual([
        'a',
        'b',
        'c',
      ]);
    });

    it('fails as a whole when a later page fails, and keeps the error', async () => {
      const sdk = {
        listings: {
          query: jest.fn(async params => {
            if (params.page === 2) throw new Error('network');
            return response(['a'], 2);
          }),
        },
      };
      const store = makeStore(sdk);
      await store.dispatch(loadData({}, '', config));
      expect(store.getState().FindACoachPage.error).toBeTruthy();
      expect(store.getState().FindACoachPage.sessionIds).toEqual([]);
    });

    it('stops at a sane number of pages rather than looping on a runaway count', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const sdk = { listings: { query: jest.fn(async () => response(['a'], 5000)) } };
      const store = makeStore(sdk);
      await store.dispatch(loadData({}, '', config));
      expect(sdk.listings.query).toHaveBeenCalledTimes(MAX_PAGES);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });
  });
});
