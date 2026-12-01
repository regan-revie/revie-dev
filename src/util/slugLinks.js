import { createSlug } from './urlHelpers';

/**
 * Where a coach or a session lives: the readable address when she has one, the id address otherwise.
 *
 *   coach    /coach/maya-r                 (route CoachProfilePage)   else /u/{id}   (ProfilePage)
 *   session  /coach/maya-r/her-session     (route CoachSessionPage)   else /l/{title}/{id}  (ListingPage)
 *
 * The server makes the slugs (server/api/slugs/) and copies them onto the coach (`publicData.coachSlug`)
 * and each of her sessions (`publicData.coachSlug`, `publicData.sessionSlug`), so a link can be built
 * from the user or listing the page already has. A coach or session without them yet (just published,
 * the loop has not run) falls back to the old address, which the server redirects once the slug exists.
 *
 * Each function returns `{name, params}`, the shape `NamedLink` and `createResourceLocatorString` take.
 */

const idOf = entity => entity?.id?.uuid || entity?.id || null;

export const coachSlugOf = user => user?.attributes?.profile?.publicData?.coachSlug || null;

/** The route for a coach's public profile. `user` is a user or currentUser entity. */
export const profileRoute = user => {
  const coachSlug = coachSlugOf(user);
  return coachSlug
    ? { name: 'CoachProfilePage', params: { coachSlug } }
    : { name: 'ProfilePage', params: { id: idOf(user) } };
};

/** The route for a session (a listing). */
export const sessionRoute = listing => {
  const { coachSlug, sessionSlug } = listing?.attributes?.publicData || {};
  return coachSlug && sessionSlug
    ? { name: 'CoachSessionPage', params: { coachSlug, sessionSlug } }
    : {
        name: 'ListingPage',
        params: { id: idOf(listing), slug: createSlug(listing?.attributes?.title || '') },
      };
};

/** Whether the readable address exists yet (the "Copy your link" control needs the real one). */
export const hasReadableProfileLink = user => Boolean(coachSlugOf(user));
export const hasReadableSessionLink = listing => {
  const { coachSlug, sessionSlug } = listing?.attributes?.publicData || {};
  return Boolean(coachSlug && sessionSlug);
};
