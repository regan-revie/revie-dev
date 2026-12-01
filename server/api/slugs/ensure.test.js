const { createMemoryStore } = require('./memoryStore');
const { ensureCoachSlug, ensureSessionSlug } = require('./ensure');

const coach = (store, userId, firstName, lastName) =>
  ensureCoachSlug({ store, userId, firstName, lastName });

describe('ensureCoachSlug', () => {
  it('gives a new coach first-name-and-initial', async () => {
    const store = createMemoryStore();
    expect(await coach(store, 'u1', 'Maya', 'Roberts')).toEqual({
      slug: 'maya-r',
      changed: true,
      renamed: false,
    });
  });

  it('changes nothing the second time', async () => {
    const store = createMemoryStore();
    await coach(store, 'u1', 'Maya', 'Roberts');
    expect(await coach(store, 'u1', 'Maya', 'Roberts')).toEqual({
      slug: 'maya-r',
      changed: false,
      renamed: false,
    });
  });

  it('gives clashes -2 and -3, in the order they came', async () => {
    const store = createMemoryStore();
    expect((await coach(store, 'u1', 'Maya', 'Roberts')).slug).toBe('maya-r');
    expect((await coach(store, 'u2', 'Maya', 'Reyes')).slug).toBe('maya-r-2');
    expect((await coach(store, 'u3', 'Maya', 'Rao')).slug).toBe('maya-r-3');
  });

  it('keeps a clash-numbered slug for her, as long as her name still asks for that base', async () => {
    const store = createMemoryStore();
    await coach(store, 'u1', 'Maya', 'Roberts');
    await coach(store, 'u2', 'Maya', 'Reyes');
    const again = await coach(store, 'u2', 'Maya', 'Reyes');
    expect(again).toEqual({ slug: 'maya-r-2', changed: false, renamed: false });
  });

  it('strips accents', async () => {
    const store = createMemoryStore();
    expect((await coach(store, 'u1', 'Zoë', 'Élan')).slug).toBe('zoe-e');
  });

  it('falls back to "coach" for a name with no usable letters, then -2', async () => {
    const store = createMemoryStore();
    expect((await coach(store, 'u1', '李', '雷')).slug).toBe('coach');
    expect((await coach(store, 'u2', '李', '雷')).slug).toBe('coach-2');
  });

  describe('a rename', () => {
    it('makes a new current slug and keeps the old one, which still belongs to her', async () => {
      const store = createMemoryStore();
      await coach(store, 'u1', 'Maya', 'Roberts');
      const renamed = await coach(store, 'u1', 'Maya', 'Stone');
      expect(renamed).toEqual({ slug: 'maya-s', changed: true, renamed: true });
      expect(await store.getCurrentCoachSlug('u1')).toBe('maya-s');
      expect(await store.coachSlugOwner('maya-r')).toBe('u1');
      // The old link finds her, and knows what she is called now (so it can redirect).
      expect(await store.findCoachBySlug('maya-r')).toEqual({
        userId: 'u1',
        currentSlug: 'maya-s',
      });
    });

    it('never hands her old slug to someone else: the next Maya R. gets -2', async () => {
      const store = createMemoryStore();
      await coach(store, 'u1', 'Maya', 'Roberts');
      await coach(store, 'u1', 'Maya', 'Stone');
      expect((await coach(store, 'u2', 'Maya', 'Reyes')).slug).toBe('maya-r-2');
    });

    it('takes her own old slug back when the name comes back', async () => {
      const store = createMemoryStore();
      await coach(store, 'u1', 'Maya', 'Roberts');
      await coach(store, 'u1', 'Maya', 'Stone');
      const back = await coach(store, 'u1', 'Maya', 'Roberts');
      expect(back).toEqual({ slug: 'maya-r', changed: true, renamed: true });
      expect(await store.getCurrentCoachSlug('u1')).toBe('maya-r');
      expect(await store.findCoachBySlug('maya-s')).toEqual({
        userId: 'u1',
        currentSlug: 'maya-r',
      });
    });
  });
});

describe('ensureSessionSlug', () => {
  const session = (store, listingId, title, coachUserId = 'u1') =>
    ensureSessionSlug({ store, coachUserId, listingId, title });

  it('makes a slug from the title', async () => {
    const store = createMemoryStore();
    expect(
      (await session(store, 'l1', 'Get clear on your next career move, then make it.')).slug
    ).toBe('get-clear-on-your-next-career-move-then-make-it');
  });

  it('is unique per coach: the same title twice gets -2', async () => {
    const store = createMemoryStore();
    expect((await session(store, 'l1', 'Career clarity')).slug).toBe('career-clarity');
    expect((await session(store, 'l2', 'Career clarity')).slug).toBe('career-clarity-2');
  });

  it('may repeat across different coaches', async () => {
    const store = createMemoryStore();
    await session(store, 'l1', 'Career clarity', 'u1');
    expect((await session(store, 'l2', 'Career clarity', 'u2')).slug).toBe('career-clarity');
  });

  it('keeps the old slug when the title changes, and the old link finds the session', async () => {
    const store = createMemoryStore();
    await coach(store, 'u1', 'Maya', 'Roberts');
    await session(store, 'l1', 'Career clarity');
    const renamed = await session(store, 'l1', 'Career clarity in 60 minutes');
    expect(renamed).toEqual({
      slug: 'career-clarity-in-60-minutes',
      changed: true,
      renamed: true,
    });
    expect(await store.findSessionBySlugs('maya-r', 'career-clarity')).toEqual({
      userId: 'u1',
      listingId: 'l1',
      coachSlug: 'maya-r',
      sessionSlug: 'career-clarity-in-60-minutes',
    });
  });

  it('an old coach slug and an old session slug together still find the session', async () => {
    const store = createMemoryStore();
    await coach(store, 'u1', 'Maya', 'Roberts');
    await session(store, 'l1', 'Career clarity');
    await coach(store, 'u1', 'Maya', 'Stone');
    await session(store, 'l1', 'Clarity, now');
    expect(await store.findSessionBySlugs('maya-r', 'career-clarity')).toEqual({
      userId: 'u1',
      listingId: 'l1',
      coachSlug: 'maya-s',
      sessionSlug: 'clarity-now',
    });
  });

  it('does not let a new session take a title another of hers once had', async () => {
    const store = createMemoryStore();
    await session(store, 'l1', 'Career clarity');
    await session(store, 'l1', 'Something else');
    expect((await session(store, 'l2', 'Career clarity')).slug).toBe('career-clarity-2');
  });
});
