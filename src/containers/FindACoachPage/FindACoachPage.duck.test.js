import { configureStore } from '@reduxjs/toolkit';

import reducer, {
  loadData,
  loadSessions,
  sessionsQueryParams,
  MAX_SESSIONS,
} from './FindACoachPage.duck';

// The marketplace entities action is a different duck's business; only that it was dispatched matters.
jest.mock('../../ducks/marketplaceData.duck', () => ({
  // A plain function: the jest config resets jest.fn() mocks between tests.
  addMarketplaceEntities: () => ({ type: 'marketplaceData/addEntities' }),
}));

const response = ids => ({
  data: { data: ids.map(id => ({ id: { uuid: id } })), meta: { totalItems: ids.length } },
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
    expect(params.perPage).toBe(MAX_SESSIONS);
    expect(params.include).toEqual(['author', 'author.profileImage']);
    // No filter is sent: the grouping and every chip happen in the browser.
    expect(Object.keys(params)).not.toEqual(expect.arrayContaining(['pub_categoryLevel1']));
    expect(params).toEqual(sessionsQueryParams());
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
});
