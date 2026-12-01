import { resolveCoachSlug, resolveSessionSlug } from '../../ducks/slugs.duck';

/**
 * Data loading for the readable addresses. /coach/maya-r renders the coach's profile page and
 * /coach/maya-r/her-session the session page; both pages load by id, so each loader first turns the
 * slug into the id (slugs.duck.js), then runs the page's own loader unchanged. An address nobody has
 * loads nothing, and the route component (SlugRouteComponents.js) shows the not-found page.
 */

export const loadViaCoachSlug = pageLoadData => (params, search, config) => async dispatch => {
  const found = await dispatch(resolveCoachSlug(params.coachSlug));
  if (!found) return null;
  return dispatch(pageLoadData({ id: found.userId }, search, config));
};

export const loadViaSessionSlug = pageLoadData => (params, search, config) => async dispatch => {
  const found = await dispatch(resolveSessionSlug(params.coachSlug, params.sessionSlug));
  if (!found) return null;
  return dispatch(pageLoadData({ id: found.listingId, slug: found.sessionSlug }, search, config));
};
