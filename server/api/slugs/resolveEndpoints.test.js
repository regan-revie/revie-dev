jest.mock('./store', () => ({
  isAvailable: jest.fn(),
  findCoachBySlug: jest.fn(),
  findSessionBySlugs: jest.fn(),
}));
jest.mock('../../log', () => ({ error: jest.fn() }));

const store = require('./store');
const { resolveCoach, resolveSession } = require('./resolveEndpoints');

const response = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.set = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => store.isAvailable.mockReturnValue(true));

describe('GET /api/slugs/coach/:slug', () => {
  it('answers with her id and CURRENT slug, so a page reached by an old slug can tell', async () => {
    store.findCoachBySlug.mockResolvedValue({ userId: 'u1', currentSlug: 'maya-s' });
    const res = response();
    await resolveCoach({ params: { slug: 'Maya-R' } }, res);
    expect(store.findCoachBySlug).toHaveBeenCalledWith('maya-r');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ userId: 'u1', coachSlug: 'maya-s' });
  });

  it('404s for a slug nobody has', async () => {
    store.findCoachBySlug.mockResolvedValue(null);
    const res = response();
    await resolveCoach({ params: { slug: 'nobody' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('503s without a database', async () => {
    store.isAvailable.mockReturnValue(false);
    const res = response();
    await resolveCoach({ params: { slug: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(503);
  });
});

describe('GET /api/slugs/session/:coachSlug/:sessionSlug', () => {
  it('answers with the listing id and both current slugs', async () => {
    const found = { userId: 'u1', listingId: 'l1', coachSlug: 'maya-r', sessionSlug: 'new-title' };
    store.findSessionBySlugs.mockResolvedValue(found);
    const res = response();
    await resolveSession({ params: { coachSlug: 'maya-r', sessionSlug: 'old-title' } }, res);
    expect(res.json).toHaveBeenCalledWith(found);
  });

  it('404s for an unknown session', async () => {
    store.findSessionBySlugs.mockResolvedValue(null);
    const res = response();
    await resolveSession({ params: { coachSlug: 'maya-r', sessionSlug: 'nope' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
