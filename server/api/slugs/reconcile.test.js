jest.mock('../nylas/integration', () => ({ getIntegrationSdk: jest.fn() }));
jest.mock('./store', () => ({ isAvailable: jest.fn() }));
jest.mock('./sync', () => ({
  syncCoachSlugs: jest.fn(),
  didChange: jest.fn(),
}));
jest.mock('../../log', () => ({ error: jest.fn() }));

const integration = require('../nylas/integration');
const store = require('./store');
const { syncCoachSlugs, didChange } = require('./sync');
const { runSlugSync } = require('./reconcile');

const user = id => ({ id: { uuid: id }, type: 'user', attributes: { profile: {} } });
const listing = (id, authorId) => ({
  id: { uuid: id },
  attributes: { publicData: {} },
  relationships: { author: { data: { id: { uuid: authorId } } } },
});

describe('runSlugSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store.isAvailable.mockReturnValue(true);
    syncCoachSlugs.mockResolvedValue({ errors: [] });
    didChange.mockReturnValue(false);
  });

  it('does nothing without Integration API credentials or a database', async () => {
    integration.getIntegrationSdk.mockReturnValue(null);
    expect(await runSlugSync()).toEqual({ skipped: true });

    integration.getIntegrationSdk.mockReturnValue({});
    store.isAvailable.mockReturnValue(false);
    expect(await runSlugSync()).toEqual({ skipped: true });
  });

  it('uses the listings it is handed and queries Sharetribe for none itself', async () => {
    const sdk = { listings: { query: jest.fn() } };
    integration.getIntegrationSdk.mockReturnValue(sdk);
    const shared = jest.fn(
      async () => new Map([['u1', { author: user('u1'), listings: [listing('l1', 'u1')] }]])
    );

    const summary = await runSlugSync({ getListingsByCoach: shared });

    expect(shared).toHaveBeenCalledWith(sdk);
    expect(sdk.listings.query).not.toHaveBeenCalled();
    expect(syncCoachSlugs).toHaveBeenCalledTimes(1);
    expect(summary).toEqual({ coaches: 1, changed: 0, failed: 0 });
  });

  it('queries for the published listings itself when it is not handed any', async () => {
    const sdk = {
      listings: {
        query: jest.fn().mockResolvedValue({
          data: {
            data: [listing('l1', 'u1')],
            included: [user('u1')],
            meta: { totalPages: 1 },
          },
        }),
      },
    };
    integration.getIntegrationSdk.mockReturnValue(sdk);

    await runSlugSync();

    expect(sdk.listings.query).toHaveBeenCalledTimes(1);
    expect(sdk.listings.query).toHaveBeenCalledWith(
      expect.objectContaining({ states: 'published', include: ['author'] })
    );
    expect(syncCoachSlugs).toHaveBeenCalledTimes(1);
  });
});
