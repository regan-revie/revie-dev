const { createDetailsService, parseIds, nextFreeStart, queryRatingsWithSdk } = require('./details');

const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ANONYMOUS = { anonymous: true };
const NOW = Date.parse('2026-12-02T10:00:00Z');
const HOUR = 3600;

const listing = (n, overrides = {}) => ({
  id: { uuid: id(n) },
  attributes: {
    availabilityPlan: { timezone: 'UTC' },
    publicData: {
      calendarBookingEnabled: true,
      nylasConfigurationId: `cfg-${n}`,
      nylasMinBookingNoticeMinutes: 0,
      ...overrides,
    },
  },
});

// A fake calendar: each configuration offers the slots in `slotsByConfig`, in seconds.
const makeNylas = slotsByConfig => {
  const calls = { sessions: 0, availability: 0 };
  const state = { failing: false };
  return {
    calls,
    state,
    nylas: {
      createSession: async cfg => {
        calls.sessions += 1;
        return `session:${cfg}`;
      },
      fetchAvailability: async ({ sessionId }) => {
        calls.availability += 1;
        if (state.failing) throw new Error('nylas down');
        return (slotsByConfig[sessionId.replace('session:', '')] || []).map(start => ({
          start_time: start,
          end_time: start + HOUR,
        }));
      },
      // These two have their own tests; here every slot counts.
      filterSlotsByOpenHours: slots => slots,
      filterSlotsByNotice: slots => slots,
    },
  };
};

const makeService = ({ listings, slotsByConfig = {}, ratings = {}, now = () => NOW }) => {
  const kit = makeNylas(slotsByConfig);
  const byCoach = new Map();
  listings.forEach((l, i) => byCoach.set(id(900 + i), { author: {}, listings: [l] }));
  const queryRatings = jest.fn(async (sdk, userId) => ratings[userId] || []);
  const fetches = jest.fn(async () => byCoach);
  const service = createDetailsService({
    now,
    nylas: kit.nylas,
    getListingsByCoach: fetches,
    getIntegrationSdk: () => ({}),
    getAnonymousSdk: () => ANONYMOUS,
    queryRatings,
  });
  return { service, kit, queryRatings, fetches, coachIds: [...byCoach.keys()] };
};

describe('parseIds()', () => {
  it('keeps valid, distinct ids and drops everything else', () => {
    expect(parseIds(`${id(1)}, ${id(1)},nope,${id(2)},`)).toEqual([id(1), id(2)]);
    expect(parseIds(undefined)).toEqual([]);
  });

  it('never returns more than 100 ids', () => {
    const many = Array.from({ length: 150 }, (_, i) => id(i)).join(',');
    expect(parseIds(many)).toHaveLength(100);
  });
});

describe('nextFreeStart()', () => {
  it('is the earliest free time, in milliseconds', async () => {
    const { nylas } = makeNylas({ 'cfg-1': [NOW / 1000 + 5 * 86400, NOW / 1000 + 2 * 86400] });
    const start = await nextFreeStart(listing(1), NOW, nylas);
    expect(start).toBe(NOW + 2 * 86400000);
  });

  it('is null with no calendar set up, without asking Nylas', async () => {
    const { nylas, calls } = makeNylas({});
    expect(
      await nextFreeStart(listing(1, { calendarBookingEnabled: false }), NOW, nylas)
    ).toBeNull();
    expect(
      await nextFreeStart(listing(2, { nylasConfigurationId: undefined }), NOW, nylas)
    ).toBeNull();
    expect(calls.sessions).toBe(0);
  });

  it('is null, not an error, when Nylas fails', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const nylas = {
      createSession: async () => {
        throw new Error('down');
      },
    };
    expect(await nextFreeStart(listing(1), NOW, nylas)).toBeNull();
    spy.mockRestore();
  });
});

describe('details()', () => {
  it('answers for the requested sessions and coaches only, from the listings snapshot', async () => {
    const { service, coachIds } = makeService({
      listings: [listing(1), listing(2)],
      slotsByConfig: { 'cfg-1': [NOW / 1000 + 86400], 'cfg-2': [NOW / 1000 + 3 * 86400] },
      ratings: { [id(900)]: [5, 4, 5] },
    });
    const result = await service.details({
      sessionIds: [id(1), id(77)], // 77 is not published: ignored
      coachIds: [coachIds[0], id(555)], // 555 is nobody's: ignored
    });
    expect(result.nextAvailable).toEqual({ [id(1)]: NOW + 86400000 });
    expect(result.ratings).toEqual({ [id(900)]: [5, 4, 5] });
  });

  it('remembers answers: a second page view asks Nylas and Sharetribe for nothing', async () => {
    let clock = NOW;
    const { service, kit, queryRatings, coachIds } = makeService({
      listings: [listing(1)],
      slotsByConfig: { 'cfg-1': [NOW / 1000 + 86400] },
      now: () => clock,
    });
    const ask = () => service.details({ sessionIds: [id(1)], coachIds });
    await ask();
    clock += 5 * 60 * 1000; // five minutes later: still remembered
    await ask();
    expect(kit.calls.availability).toBe(1);
    expect(queryRatings).toHaveBeenCalledTimes(1);

    clock += 10 * 60 * 1000; // fifteen minutes: dates are asked again, ratings (an hour) are not
    await ask();
    expect(kit.calls.availability).toBe(2);
    expect(queryRatings).toHaveBeenCalledTimes(1);
  });

  it('shares one answer between visitors asking at the same moment', async () => {
    const { service, kit } = makeService({
      listings: [listing(1)],
      slotsByConfig: { 'cfg-1': [NOW / 1000 + 86400] },
    });
    await Promise.all([
      service.details({ sessionIds: [id(1)], coachIds: [] }),
      service.details({ sessionIds: [id(1)], coachIds: [] }),
    ]);
    expect(kit.calls.availability).toBe(1);
  });

  it('is a 503 when the Integration API is not configured', async () => {
    const service = createDetailsService({ getIntegrationSdk: () => null });
    await expect(service.details({ sessionIds: [], coachIds: [] })).rejects.toMatchObject({
      status: 503,
    });
  });

  it('leaves a coach out when her ratings cannot be read, and does not remember the failure', async () => {
    const { service, queryRatings, coachIds } = makeService({ listings: [listing(1)] });
    queryRatings.mockRejectedValueOnce(new Error('boom'));
    const first = await service.details({ sessionIds: [], coachIds });
    expect(first.ratings).toEqual({});
    const second = await service.details({ sessionIds: [], coachIds });
    expect(second.ratings).toEqual({ [coachIds[0]]: [] });
  });
});

describe('queryRatingsWithSdk()', () => {
  it("counts only clients' reviews of the coach", async () => {
    const sdk = {
      reviews: {
        query: jest.fn(async () => ({
          data: {
            data: [
              { attributes: { type: 'ofProvider', rating: 5 } },
              { attributes: { type: 'ofCustomer', rating: 1 } },
              { attributes: { type: 'ofProvider', rating: 4 } },
            ],
          },
        })),
      },
    };
    expect(await queryRatingsWithSdk(sdk, id(1))).toEqual([5, 4]);
    expect(sdk.reviews.query).toHaveBeenCalledWith(
      expect.objectContaining({ subject_id: id(1), state: 'public' })
    );
  });
});

describe('warm(): the job that keeps the answers ready', () => {
  const MIN = 60 * 1000;
  const EVERY = 8 * MIN;
  const slots = start => ({ 'cfg-1': [start], 'cfg-2': [start] });

  const setup = (extra = {}) => {
    let t = NOW;
    const made = makeService({
      listings: [listing(1), listing(2), listing(3, { calendarBookingEnabled: false })],
      slotsByConfig: slots(NOW / 1000 + 86400),
      now: () => t,
      ...extra,
    });
    return { ...made, advance: ms => (t += ms), sessionIds: [id(1), id(2)] };
  };
  const visit = ({ service, coachIds, sessionIds }) =>
    service.details({ sessionIds, coachIds, visitorSdk: {} });

  it('asks Nylas twice per bookable session, and no one about a session with no calendar', async () => {
    const { service, kit, fetches } = setup();
    const result = await service.warm({ getListingsByCoach: fetches, everyMs: EVERY });
    expect(kit.calls).toEqual({ sessions: 2, availability: 2 });
    expect(result).toMatchObject({ sessions: 2, coaches: 2, nextRefreshed: 2 });
  });

  it('asks Sharetribe only for the listings, through the shared getter it is given', async () => {
    const { service, fetches } = setup();
    await service.warm({ getListingsByCoach: fetches, everyMs: EVERY });
    expect(fetches).toHaveBeenCalledTimes(1);
    expect(fetches.mock.calls[0][1]).toEqual({ maxAgeMs: 3 * MIN });
  });

  it('is skipped when the Integration API is not configured', async () => {
    const service = createDetailsService({ getIntegrationSdk: () => null });
    expect(await service.warm({ getListingsByCoach: jest.fn(), everyMs: EVERY })).toEqual({
      skipped: true,
    });
  });

  it('leaves a visitor a ready answer: no Nylas call when they arrive after the memory would have run out', async () => {
    const kit = setup();
    await visit(kit); // first visitor, 10-minute memory
    kit.kit.calls.sessions = 0;
    kit.kit.calls.availability = 0;

    kit.advance(8 * MIN);
    await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    expect(kit.kit.calls.availability).toBe(2); // refreshed at minute 8

    kit.advance(4 * MIN); // minute 12: the first answer would have expired at 10
    await visit(kit);
    expect(kit.kit.calls.availability).toBe(2); // nothing new for the visitor
  });

  it('does not ask again for an answer a visitor refreshed a minute ago', async () => {
    const kit = setup();
    kit.advance(7 * MIN);
    await visit(kit);
    kit.kit.calls.availability = 0;
    kit.advance(1 * MIN);
    await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    expect(kit.kit.calls.availability).toBe(0);
  });

  it("reads a coach's ratings about once an hour, not on every run", async () => {
    const kit = setup({ ratings: { [id(900)]: [5, 5, 4] } });
    await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    expect(kit.queryRatings).toHaveBeenCalledTimes(2); // both coaches, first run
    kit.queryRatings.mockClear();

    for (let run = 0; run < 5; run += 1) {
      kit.advance(EVERY);
      // eslint-disable-next-line no-await-in-loop
      await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    }
    expect(kit.queryRatings).not.toHaveBeenCalled(); // 40 minutes in

    kit.advance(EVERY * 2); // 56 minutes: the hour's memory is about to run out
    await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    expect(kit.queryRatings).toHaveBeenCalledTimes(2);
    expect(kit.queryRatings.mock.calls[0][0]).toBe(ANONYMOUS); // no visitor: an anonymous client

    const after = await visit(kit);
    expect(after.ratings[id(900)]).toEqual([5, 5, 4]);
  });

  it('a session that fails keeps its old date, and the run goes on', async () => {
    const kit = setup();
    const before = await visit(kit);
    expect(before.nextAvailable[id(1)]).toBe(NOW + 86400000);
    kit.advance(EVERY);
    kit.kit.state.failing = true;
    const result = await kit.service.warm({ getListingsByCoach: kit.fetches, everyMs: EVERY });
    expect(result).toMatchObject({ nextRefreshed: 0, failed: 2 }); // nothing replaced, both counted
    kit.advance(1 * MIN);
    const after = await visit(kit);
    expect(after.nextAvailable[id(1)]).toBe(NOW + 86400000); // still the old date, not "nothing free"
  });
});
