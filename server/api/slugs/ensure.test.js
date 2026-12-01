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
      previous: null,
    });
  });

  it('changes nothing the second time', async () => {
    const store = createMemoryStore();
    await coach(store, 'u1', 'Maya', 'Roberts');
    expect(await coach(store, 'u1', 'Maya', 'Roberts')).toEqual({
      slug: 'maya-r',
      changed: false,
      renamed: false,
      previous: 'maya-r',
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
    expect(again).toEqual({
      slug: 'maya-r-2',
      changed: false,
      renamed: false,
      previous: 'maya-r-2',
    });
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
      expect(renamed).toEqual({
        slug: 'maya-s',
        changed: true,
        renamed: true,
        previous: 'maya-r',
      });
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
      expect(back).toEqual({
        slug: 'maya-r',
        changed: true,
        renamed: true,
        previous: 'maya-s',
      });
      expect(await store.getCurrentCoachSlug('u1')).toBe('maya-r');
      expect(await store.findCoachBySlug('maya-s')).toEqual({
        userId: 'u1',
        currentSlug: 'maya-r',
      });
    });
  });
});

describe('ensureCoachSlug: the slug comes from the public display name', () => {
  const named = (store, userId, displayName, rest = {}) =>
    ensureCoachSlug({
      store,
      userId,
      displayName,
      firstName: 'Maya',
      lastName: 'Roberts',
      ...rest,
    });

  it('uses the display name as written, not first name + initial', async () => {
    const store = createMemoryStore();
    expect((await named(store, 'u1', 'Dev')).slug).toBe('dev');
    expect((await named(store, 'u2', 'Julia S.')).slug).toBe('julia-s');
    expect((await named(store, 'u3', 'Zoë Élan')).slug).toBe('zoe-elan');
  });

  it('falls back to first name + last initial with no display name, or one with no letters', async () => {
    const store = createMemoryStore();
    expect((await named(store, 'u1', undefined)).slug).toBe('maya-r');
    expect((await named(store, 'u2', '')).slug).toBe('maya-r-2');
    expect((await named(store, 'u3', '李 ☆')).slug).toBe('maya-r-3');
  });

  it('numbers a clash on the display name: -2, -3', async () => {
    const store = createMemoryStore();
    expect((await named(store, 'u1', 'Dev')).slug).toBe('dev');
    expect((await named(store, 'u2', 'Dev')).slug).toBe('dev-2');
    expect((await named(store, 'u3', 'Dev')).slug).toBe('dev-3');
  });

  it('keeps her number while her display name still asks for that base', async () => {
    const store = createMemoryStore();
    await named(store, 'u1', 'Dev');
    await named(store, 'u2', 'Dev');
    expect(await named(store, 'u2', 'Dev')).toEqual({
      slug: 'dev-2',
      changed: false,
      renamed: false,
      previous: 'dev-2',
    });
  });

  it('moves a coach whose slug was made from her name to the display-name slug, old one redirecting', async () => {
    const store = createMemoryStore();
    // How the first version made it: first name + last initial.
    await ensureCoachSlug({ store, userId: 'u1', firstName: 'Devika', lastName: 'Bose' });
    expect(await store.getCurrentCoachSlug('u1')).toBe('devika-b');

    const moved = await named(store, 'u1', 'Dev', { firstName: 'Devika', lastName: 'Bose' });
    expect(moved).toEqual({ slug: 'dev', changed: true, renamed: true, previous: 'devika-b' });
    expect(await store.getCurrentCoachSlug('u1')).toBe('dev');
    expect(await store.findCoachBySlug('devika-b')).toEqual({ userId: 'u1', currentSlug: 'dev' });
  });

  it('leaves a coach alone when her slug already matches her display name', async () => {
    const store = createMemoryStore();
    await ensureCoachSlug({ store, userId: 'u1', firstName: 'Julia', lastName: 'Stone' });
    const again = await named(store, 'u1', 'Julia S.', { firstName: 'Julia', lastName: 'Stone' });
    expect(again.changed).toBe(false);
    expect(again.slug).toBe('julia-s');
  });

  describe('when she changes her display name', () => {
    it('creates the new slug and keeps the old one, which still finds her', async () => {
      const store = createMemoryStore();
      await named(store, 'u1', 'Julia S.');
      const renamed = await named(store, 'u1', 'Julia Stone');
      expect(renamed).toEqual({
        slug: 'julia-stone',
        changed: true,
        renamed: true,
        previous: 'julia-s',
      });
      expect(await store.findCoachBySlug('julia-s')).toEqual({
        userId: 'u1',
        currentSlug: 'julia-stone',
      });
    });

    it('keeps old slugs reserved: nobody else can take julia-s', async () => {
      const store = createMemoryStore();
      await named(store, 'u1', 'Julia S.');
      await named(store, 'u1', 'Julia Stone');
      expect((await named(store, 'u2', 'Julia S.')).slug).toBe('julia-s-2');
    });

    it('takes her own old slug back when the display name comes back', async () => {
      const store = createMemoryStore();
      await named(store, 'u1', 'Julia S.');
      await named(store, 'u1', 'Julia Stone');
      const back = await named(store, 'u1', 'Julia S.');
      expect(back).toEqual({
        slug: 'julia-s',
        changed: true,
        renamed: true,
        previous: 'julia-stone',
      });
    });

    it('changing only her real name does not move the slug while a display name is set', async () => {
      const store = createMemoryStore();
      await named(store, 'u1', 'Dev', { lastName: 'Bose' });
      const again = await named(store, 'u1', 'Dev', { lastName: 'Basu' });
      expect(again.changed).toBe(false);
      expect(again.slug).toBe('dev');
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
