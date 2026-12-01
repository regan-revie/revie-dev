/**
 * Express middleware that sends old and renamed links to the right address with a 301, before the app
 * renders anything. See redirects.js for which links. If the database is unavailable or a lookup
 * fails, the request just carries on and renders as it always did: a link must never break because
 * the redirect table could not be read.
 */

const store = require('./store');
const log = require('../../log');
const { redirectTargetFor } = require('./redirects');

const FIRST_SEGMENTS = new Set(['u', 'l', 'coach']);

const slugRedirects = async (req, res, next) => {
  try {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || !store.isAvailable()) {
      next();
      return;
    }
    const first = req.path.split('/').filter(Boolean)[0];
    if (!FIRST_SEGMENTS.has(first)) {
      next();
      return;
    }
    const target = await redirectTargetFor(req.path, store);
    if (target) {
      const queryStart = req.originalUrl.indexOf('?');
      const query = queryStart >= 0 ? req.originalUrl.slice(queryStart) : '';
      res.redirect(301, `${target}${query}`);
      return;
    }
  } catch (e) {
    log.error(e, 'slug-redirect-failed', { path: req.path });
  }
  next();
};

module.exports = slugRedirects;
