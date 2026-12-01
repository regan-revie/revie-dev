/**
 * Where an old or out-of-date link should be sent, as a permanent (301) redirect.
 *
 *   /u/{id}                a coach's profile by id          -> /coach/{slug}
 *   /l/{slug}/{id}         a session by id                  -> /coach/{coach-slug}/{session-slug}
 *   /l/{id}                the short form of the same       -> the same
 *   /coach/{old-slug}      a slug she had before a rename   -> /coach/{current}
 *   /coach/{c}/{old}       an old coach and/or session slug -> /coach/{current}/{current}
 *
 * Only these exact shapes: /u/{id}/{variant} and /l/{slug}/{id}/{edit, checkout...} are the coach's
 * own working pages and stay where they are. A coach or session with no slug yet (a draft, a
 * session published before the backfill) simply is not redirected and renders where it is.
 *
 * `null` means "leave it alone". Pure apart from the store it is given, so it is tested with the
 * in-memory one.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const coachPath = slug => `/coach/${slug}`;
const sessionPath = (coachSlug, sessionSlug) => `/coach/${coachSlug}/${sessionSlug}`;

/**
 * @param {string} pathname the request path, without the query string
 * @param {object} store slug store (reading functions)
 * @returns {Promise<string|null>} the path to redirect to, or null
 */
const redirectTargetFor = async (pathname, store) => {
  const segments = pathname.split('/').filter(Boolean);
  const [first, second, third] = segments;

  if (first === 'u' && segments.length === 2 && UUID.test(second)) {
    const coach = await store.findCoachByUserId(second.toLowerCase());
    return coach ? coachPath(coach.currentSlug) : null;
  }

  if (first === 'l') {
    const id = segments.length === 3 ? third : segments.length === 2 ? second : null;
    if (id && UUID.test(id)) {
      const session = await store.findSessionByListingId(id.toLowerCase());
      return session ? sessionPath(session.coachSlug, session.sessionSlug) : null;
    }
    return null;
  }

  if (first === 'coach' && segments.length === 2) {
    const slug = decodeURIComponent(second);
    const coach = await store.findCoachBySlug(slug.toLowerCase());
    return coach && coach.currentSlug !== slug ? coachPath(coach.currentSlug) : null;
  }

  if (first === 'coach' && segments.length === 3) {
    const [coachSlug, sessionSlug] = [decodeURIComponent(second), decodeURIComponent(third)];
    const session = await store.findSessionBySlugs(
      coachSlug.toLowerCase(),
      sessionSlug.toLowerCase()
    );
    if (!session) return null;
    return session.coachSlug !== coachSlug || session.sessionSlug !== sessionSlug
      ? sessionPath(session.coachSlug, session.sessionSlug)
      : null;
  }

  return null;
};

module.exports = { redirectTargetFor };
