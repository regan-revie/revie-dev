const { createMemoryStore } = require('./memoryStore');
const { redirectTargetFor } = require('./redirects');

const USER = '11111111-1111-4111-8111-111111111111';
const LISTING = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';

const setup = async () => {
  const store = createMemoryStore();
  await store.claimCoachSlug(USER, 'maya-r');
  await store.claimSessionSlug(USER, LISTING, 'career-clarity');
  return store;
};

describe('old links redirect to the readable ones', () => {
  it('/u/{id} goes to /coach/{slug}', async () => {
    expect(await redirectTargetFor(`/u/${USER}`, await setup())).toBe('/coach/maya-r');
    expect(await redirectTargetFor(`/u/${USER}/`, await setup())).toBe('/coach/maya-r');
  });

  it('/l/{slug}/{id} and /l/{id} go to /coach/{slug}/{session}', async () => {
    const store = await setup();
    expect(await redirectTargetFor(`/l/anything-here/${LISTING}`, store)).toBe(
      '/coach/maya-r/career-clarity'
    );
    expect(await redirectTargetFor(`/l/${LISTING}`, store)).toBe('/coach/maya-r/career-clarity');
  });

  it("leaves the coach's own working pages alone", async () => {
    const store = await setup();
    expect(await redirectTargetFor(`/l/slug/${LISTING}/edit`, store)).toBeNull();
    expect(await redirectTargetFor(`/l/slug/${LISTING}/checkout`, store)).toBeNull();
    expect(await redirectTargetFor(`/u/${USER}/pending-approval`, store)).toBeNull();
    expect(await redirectTargetFor('/l/new', store)).toBeNull();
  });

  it('does not redirect a coach or session that has no slug yet', async () => {
    const store = await setup();
    expect(await redirectTargetFor(`/u/${OTHER}`, store)).toBeNull();
    expect(await redirectTargetFor(`/l/x/${OTHER}`, store)).toBeNull();
  });

  it('leaves everything else alone', async () => {
    const store = await setup();
    expect(await redirectTargetFor('/', store)).toBeNull();
    expect(await redirectTargetFor('/s', store)).toBeNull();
    expect(await redirectTargetFor('/u/not-an-id', store)).toBeNull();
  });
});

describe('after a rename, the old slugs keep redirecting', () => {
  const renamed = async () => {
    const store = await setup();
    await store.claimCoachSlug(USER, 'maya-s');
    await store.claimSessionSlug(USER, LISTING, 'clarity-now');
    return store;
  };

  it('an old coach slug goes to the current one', async () => {
    expect(await redirectTargetFor('/coach/maya-r', await renamed())).toBe('/coach/maya-s');
  });

  it('the current one is left alone', async () => {
    expect(await redirectTargetFor('/coach/maya-s', await renamed())).toBeNull();
    expect(await redirectTargetFor('/coach/maya-s/clarity-now', await renamed())).toBeNull();
  });

  it('an old session slug, under the old or the new coach slug, goes to both current ones', async () => {
    const store = await renamed();
    expect(await redirectTargetFor('/coach/maya-r/career-clarity', store)).toBe(
      '/coach/maya-s/clarity-now'
    );
    expect(await redirectTargetFor('/coach/maya-s/career-clarity', store)).toBe(
      '/coach/maya-s/clarity-now'
    );
    expect(await redirectTargetFor('/coach/maya-r/clarity-now', store)).toBe(
      '/coach/maya-s/clarity-now'
    );
  });

  it('the old /u/{id} and /l/{id} links go to the CURRENT slugs, not the ones in force when they were first redirected', async () => {
    const store = await renamed();
    expect(await redirectTargetFor(`/u/${USER}`, store)).toBe('/coach/maya-s');
    expect(await redirectTargetFor(`/l/x/${LISTING}`, store)).toBe('/coach/maya-s/clarity-now');
  });

  it('an unknown slug is not redirected (the page shows not-found)', async () => {
    expect(await redirectTargetFor('/coach/nobody', await renamed())).toBeNull();
    expect(await redirectTargetFor('/coach/maya-s/nothing', await renamed())).toBeNull();
  });

  it('a different capitalisation is redirected to the lowercase slug', async () => {
    expect(await redirectTargetFor('/coach/Maya-S', await renamed())).toBe('/coach/maya-s');
  });
});
