const { createMemoryStore } = require('./memoryStore');
const { syncCoachSlugs } = require('./sync');

const author = (id, firstName, lastName, publicData = {}, displayName) => ({
  id: { uuid: id },
  attributes: { profile: { firstName, lastName, displayName, publicData } },
});
const listing = (id, title, publicData = {}) => ({
  id: { uuid: id },
  attributes: { title, publicData },
});

const run = async (store, a, listings, extra = {}) => {
  const calls = { profile: [], listings: [] };
  const result = await syncCoachSlugs({
    store,
    author: a,
    listings,
    updateProfile: async args => calls.profile.push(args),
    updateListing: async args => calls.listings.push(args),
    ...extra,
  });
  return { result, calls };
};

describe('syncCoachSlugs', () => {
  it('skips a coach with no published session: she gets her slug when she publishes her first', async () => {
    const store = createMemoryStore();
    const { result, calls } = await run(store, author('u1', 'Maya', 'R'), []);
    expect(result.skipped).toBe('no published sessions');
    expect(await store.getCurrentCoachSlug('u1')).toBeNull();
    expect(calls.profile).toHaveLength(0);
  });

  it('gives the coach and each session a slug and copies them onto the profile and listings', async () => {
    const store = createMemoryStore();
    const { calls } = await run(store, author('u1', 'Maya', 'Roberts'), [
      listing('l1', 'Career clarity'),
      listing('l2', 'First 90 days'),
    ]);
    expect(calls.profile).toEqual([{ publicData: { coachSlug: 'maya-r' } }]);
    expect(calls.listings.map(c => [c.id.uuid, c.publicData])).toEqual([
      ['l1', { sessionSlug: 'career-clarity', coachSlug: 'maya-r' }],
      ['l2', { sessionSlug: 'first-90-days', coachSlug: 'maya-r' }],
    ]);
  });

  it('writes nothing the second time', async () => {
    const store = createMemoryStore();
    await run(store, author('u1', 'Maya', 'Roberts'), [listing('l1', 'Career clarity')]);
    const { calls } = await run(store, author('u1', 'Maya', 'Roberts', { coachSlug: 'maya-r' }), [
      listing('l1', 'Career clarity', { sessionSlug: 'career-clarity', coachSlug: 'maya-r' }),
    ]);
    expect(calls.profile).toHaveLength(0);
    expect(calls.listings).toHaveLength(0);
  });

  it('a rename updates the copies to the new slug (the old stays in the database)', async () => {
    const store = createMemoryStore();
    await run(store, author('u1', 'Maya', 'Roberts'), [listing('l1', 'Career clarity')]);
    const { calls } = await run(store, author('u1', 'Maya', 'Stone', { coachSlug: 'maya-r' }), [
      listing('l1', 'Career clarity', { sessionSlug: 'career-clarity', coachSlug: 'maya-r' }),
    ]);
    expect(calls.profile).toEqual([{ publicData: { coachSlug: 'maya-s' } }]);
    expect(calls.listings[0].publicData).toEqual({ coachSlug: 'maya-s' });
    expect(await store.coachSlugOwner('maya-r')).toBe('u1');
  });

  it('a dry run reports what it would do and writes nothing, even over a store with data', async () => {
    const base = createMemoryStore();
    await base.claimCoachSlug('existing', 'maya-r');
    const overlay = createMemoryStore(base);
    const { result, calls } = await run(
      overlay,
      author('u1', 'Maya', 'Roberts'),
      [listing('l1', 'Career clarity')],
      { dryRun: true }
    );
    expect(result.coach.slug).toBe('maya-r-2');
    expect(result.sessions[0]).toMatchObject({
      slug: 'career-clarity',
      needsCopy: true,
      copied: false,
    });
    expect(calls.profile).toHaveLength(0);
    expect(calls.listings).toHaveLength(0);
    // ...and the base store was not touched
    expect(await base.coachSlugOwner('maya-r-2')).toBeNull();
  });

  it('plans two new coaches called Maya R. in one dry run as maya-r and maya-r-2', async () => {
    const overlay = createMemoryStore(createMemoryStore());
    const a = await run(overlay, author('u1', 'Maya', 'R'), [listing('l1', 'A')], { dryRun: true });
    const b = await run(overlay, author('u2', 'Maya', 'R'), [listing('l2', 'A')], { dryRun: true });
    expect([a.result.coach.slug, b.result.coach.slug]).toEqual(['maya-r', 'maya-r-2']);
  });

  it('reports a failed copy and tries again next pass', async () => {
    const store = createMemoryStore();
    const { result } = await run(store, author('u1', 'Maya', 'R'), [listing('l1', 'A')], {
      updateListing: async () => {
        throw new Error('boom');
      },
    });
    expect(result.errors).toHaveLength(1);
    // The slug is already claimed, so the next pass finds the listing still lacks it and copies it.
    const next = await run(store, author('u1', 'Maya', 'R', { coachSlug: 'maya-r' }), [
      listing('l1', 'A'),
    ]);
    expect(next.calls.listings).toHaveLength(1);
    expect(next.calls.profile).toHaveLength(0);
  });
});

describe('syncCoachSlugs: the display name drives the coach slug', () => {
  it('builds it from the display name and copies it onto the profile and sessions', async () => {
    const store = createMemoryStore();
    const { calls } = await run(store, author('u1', 'Devika', 'Bose', {}, 'Dev'), [
      listing('l1', 'Career clarity'),
    ]);
    expect(await store.getCurrentCoachSlug('u1')).toBe('dev');
    expect(calls.profile).toEqual([{ publicData: { coachSlug: 'dev' } }]);
    expect(calls.listings[0].publicData).toEqual({
      sessionSlug: 'career-clarity',
      coachSlug: 'dev',
    });
  });

  it('on a display-name change makes the new slug current, re-copies it, and keeps the old redirecting', async () => {
    const store = createMemoryStore();
    await run(store, author('u1', 'Julia', 'Stone', {}, 'Julia S.'), [listing('l1', 'Clarity')]);

    const { result, calls } = await run(
      store,
      author('u1', 'Julia', 'Stone', { coachSlug: 'julia-s' }, 'Julia Stone'),
      [listing('l1', 'Clarity', { coachSlug: 'julia-s', sessionSlug: 'clarity' })]
    );
    expect(result.coach).toMatchObject({
      slug: 'julia-stone',
      renamed: true,
      previous: 'julia-s',
    });
    expect(calls.profile).toEqual([{ publicData: { coachSlug: 'julia-stone' } }]);
    expect(calls.listings[0].publicData).toEqual({ coachSlug: 'julia-stone' });
    expect(await store.findCoachBySlug('julia-s')).toEqual({
      userId: 'u1',
      currentSlug: 'julia-stone',
    });
    expect(await store.findSessionBySlugs('julia-s', 'clarity')).toMatchObject({
      listingId: 'l1',
      coachSlug: 'julia-stone',
    });
  });

  it('moves an existing coach whose slug was first name + initial, when her display name differs', async () => {
    const store = createMemoryStore();
    // Made by the first version, which had no display name in it.
    await run(store, author('u1', 'Devika', 'Bose'), [listing('l1', 'Clarity')]);
    expect(await store.getCurrentCoachSlug('u1')).toBe('devika-b');

    const { result } = await run(
      store,
      author('u1', 'Devika', 'Bose', { coachSlug: 'devika-b' }, 'Dev'),
      [listing('l1', 'Clarity', { coachSlug: 'devika-b', sessionSlug: 'clarity' })]
    );
    expect(result.coach).toMatchObject({ slug: 'dev', previous: 'devika-b', renamed: true });
    expect(await store.findCoachBySlug('devika-b')).toEqual({ userId: 'u1', currentSlug: 'dev' });
  });
});
