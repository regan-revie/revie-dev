/**
 * GET /api/slugs/coach/:slug
 * GET /api/slugs/session/:coachSlug/:sessionSlug
 *
 * "Whose is this address?" for the pages. On the server the first render is given the answer
 * directly (server/dataLoader.js); these are what the browser asks when someone clicks through to a
 * coach or session without a page load. They answer with ids that are already public (they are in
 * every link) and a current slug, so the page can correct an old address in the bar. Read-only: nothing
 * here can create or change a slug.
 */

const store = require('./store');
const log = require('../../log');

const respond = async (res, lookup) => {
  if (!store.isAvailable()) {
    res.status(503).json({ error: 'Not available' });
    return;
  }
  try {
    const found = await lookup();
    if (!found) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.status(200).json(found);
  } catch (e) {
    log.error(e, 'slug-resolve-failed', {});
    res.status(502).json({ error: 'Could not look that up' });
  }
};

const resolveCoach = (req, res) =>
  respond(res, async () => {
    const found = await store.findCoachBySlug(String(req.params.slug).toLowerCase());
    return found ? { userId: found.userId, coachSlug: found.currentSlug } : null;
  });

const resolveSession = (req, res) =>
  respond(res, () =>
    store.findSessionBySlugs(
      String(req.params.coachSlug).toLowerCase(),
      String(req.params.sessionSlug).toLowerCase()
    )
  );

module.exports = { resolveCoach, resolveSession };
