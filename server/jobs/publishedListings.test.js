const { createSharedListingsFetcher } = require('./publishedListings');

const setup = (options = {}) => {
  let time = 1_000_000;
  const fetchAll = jest.fn(async () => new Map([['u1', { author: {}, listings: [] }]]));
  const get = createSharedListingsFetcher({ now: () => time, fetchAll, ...options });
  return { get, fetchAll, advance: ms => (time += ms) };
};

describe('createSharedListingsFetcher', () => {
  it('asks Sharetribe once for callers who arrive close together, and gives them the same answer', async () => {
    const { get, fetchAll, advance } = setup({ maxAgeMs: 60_000 });
    const sdk = {};
    const first = await get(sdk);
    advance(15_000);
    const second = await get(sdk);
    advance(14_000);
    const third = await get(sdk);

    expect(fetchAll).toHaveBeenCalledTimes(1);
    expect(fetchAll).toHaveBeenCalledWith(sdk);
    expect(second).toBe(first);
    expect(third).toBe(first);
  });

  it('asks again once the answer is older than the limit', async () => {
    const { get, fetchAll, advance } = setup({ maxAgeMs: 60_000 });
    await get({});
    advance(60_000);
    await get({});
    expect(fetchAll).toHaveBeenCalledTimes(2);
  });

  it('makes callers who arrive while the query is running share it', async () => {
    let release;
    const fetchAll = jest.fn(
      () =>
        new Promise(resolve => {
          release = () => resolve(new Map());
        })
    );
    const get = createSharedListingsFetcher({ fetchAll });
    const a = get({});
    const b = get({});
    release();
    expect(await a).toBe(await b);
    expect(fetchAll).toHaveBeenCalledTimes(1);
  });

  it('does not remember a failed query: everyone waiting sees it, the next caller asks again', async () => {
    const fetchAll = jest
      .fn()
      .mockRejectedValueOnce(new Error('Sharetribe is down'))
      .mockResolvedValue(new Map());
    const get = createSharedListingsFetcher({ fetchAll });

    const a = get({});
    const b = get({});
    await expect(a).rejects.toThrow('Sharetribe is down');
    await expect(b).rejects.toThrow('Sharetribe is down');
    expect(fetchAll).toHaveBeenCalledTimes(1);

    await expect(get({})).resolves.toBeInstanceOf(Map);
    expect(fetchAll).toHaveBeenCalledTimes(2);
  });

  it('lets a caller who can live with an older answer say how old, without asking again', async () => {
    const { get, fetchAll, advance } = setup({ maxAgeMs: 60_000 });
    await get({});
    advance(150_000);
    await get({}, { maxAgeMs: 3 * 60_000 }); // fine with 2.5 minutes
    expect(fetchAll).toHaveBeenCalledTimes(1);
    await get({}); // the default limit still applies to everyone else
    expect(fetchAll).toHaveBeenCalledTimes(2);
  });

  it('prime() hands the next callers an answer somebody else fetched', async () => {
    const { get, fetchAll } = setup({ maxAgeMs: 60_000 });
    const answer = new Map([['u9', { author: {}, listings: [] }]]);
    get.prime(answer);
    expect(await get({})).toBe(answer);
    expect(fetchAll).not.toHaveBeenCalled();
  });
});
