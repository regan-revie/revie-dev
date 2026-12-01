import { createSlice } from '@reduxjs/toolkit';

import { slugResolveCoach, slugResolveSession } from '../util/api';

/**
 * Who a readable address belongs to: /coach/maya-r (a coach) and /coach/maya-r/her-session (a
 * session). The server keeps the slug <-> id table (server/api/slugs/); the pages need the id.
 *
 * On a page load the server looks the slug up itself and puts the answer straight into this state
 * (server/dataLoader.js), so the first render needs no request. Clicking through inside the app asks
 * the server instead (the two `resolve...` thunks below). Either way an entry is
 *   coach    slug -> {userId, coachSlug: <her current slug>}          or null (no such coach)
 *   session  "coachSlug/sessionSlug" -> {userId, listingId, coachSlug, sessionSlug} or null
 * and `coachSlug` / `sessionSlug` are the CURRENT ones, so a page reached by an old slug can tell.
 */

const slugsSlice = createSlice({
  name: 'slugs',
  initialState: { coach: {}, session: {} },
  reducers: {
    resolved: (state, action) => {
      Object.assign(state.coach, action.payload.coach || {});
      Object.assign(state.session, action.payload.session || {});
    },
  },
});

export const { resolved } = slugsSlice.actions;
export default slugsSlice.reducer;

export const sessionKey = (coachSlug, sessionSlug) => `${coachSlug}/${sessionSlug}`;

const notFound = e =>
  e && (e.status === 404 || e.statusText === 'Not Found' || e.error === 'Not found');

export const resolveCoachSlug = slug => async (dispatch, getState) => {
  const cached = getState().slugs?.coach?.[slug];
  if (cached !== undefined) return cached;
  // On the server the lookup is done before the page loads (server/dataLoader.js); with no answer
  // there, the browser asks again once it takes over.
  if (typeof window === 'undefined') return undefined;
  try {
    const found = await slugResolveCoach(slug);
    dispatch(resolved({ coach: { [slug]: found } }));
    return found;
  } catch (e) {
    if (notFound(e)) {
      dispatch(resolved({ coach: { [slug]: null } }));
      return null;
    }
    throw e;
  }
};

export const resolveSessionSlug = (coachSlug, sessionSlug) => async (dispatch, getState) => {
  const key = sessionKey(coachSlug, sessionSlug);
  const cached = getState().slugs?.session?.[key];
  if (cached !== undefined) return cached;
  if (typeof window === 'undefined') return undefined;
  try {
    const found = await slugResolveSession(coachSlug, sessionSlug);
    dispatch(resolved({ session: { [key]: found } }));
    return found;
  } catch (e) {
    if (notFound(e)) {
      dispatch(resolved({ session: { [key]: null } }));
      return null;
    }
    throw e;
  }
};
