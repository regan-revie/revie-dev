jest.mock('./store', () => ({
  isAvailable: jest.fn(),
  findCoachByUserId: jest.fn(),
  findCoachBySlug: jest.fn(),
  findSessionByListingId: jest.fn(),
  findSessionBySlugs: jest.fn(),
}));
jest.mock('../../log', () => ({ error: jest.fn() }));

const store = require('./store');
const slugRedirects = require('./redirectMiddleware');

const USER = '11111111-1111-4111-8111-111111111111';

const run = async (path, { method = 'GET', query = '' } = {}) => {
  const req = { method, path, originalUrl: `${path}${query}` };
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  await slugRedirects(req, res, next);
  return { res, next };
};

beforeEach(() => {
  store.isAvailable.mockReturnValue(true);
  store.findCoachByUserId.mockResolvedValue({ userId: USER, currentSlug: 'maya-r' });
});

describe('the redirect middleware', () => {
  it('sends /u/{id} to /coach/{slug} with a 301, keeping the query string', async () => {
    const { res, next } = await run(`/u/${USER}`, { query: '?ref=email' });
    expect(res.redirect).toHaveBeenCalledWith(301, '/coach/maya-r?ref=email');
    expect(next).not.toHaveBeenCalled();
  });

  it('lets a coach with no slug through to render as before', async () => {
    store.findCoachByUserId.mockResolvedValue(null);
    const { res, next } = await run(`/u/${USER}`);
    expect(res.redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
  });

  it('does not touch the database for any other path', async () => {
    const { next } = await run('/s');
    expect(next).toHaveBeenCalled();
    expect(store.findCoachByUserId).not.toHaveBeenCalled();
  });

  it('only redirects GET and HEAD', async () => {
    const { res, next } = await run(`/u/${USER}`, { method: 'POST' });
    expect(res.redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
  });

  it('carries on, never fails the page, when the database is unavailable or errors', async () => {
    store.isAvailable.mockReturnValue(false);
    expect((await run(`/u/${USER}`)).next).toHaveBeenCalled();
    store.isAvailable.mockReturnValue(true);
    store.findCoachByUserId.mockRejectedValue(new Error('connection lost'));
    const { res, next } = await run(`/u/${USER}`);
    expect(res.redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
  });
});
