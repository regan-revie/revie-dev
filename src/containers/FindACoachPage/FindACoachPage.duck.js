import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { addMarketplaceEntities } from '../../ducks/marketplaceData.duck';
import { storableError } from '../../util/errors';
import { hasPermissionToViewData, isUserAuthorized } from '../../util/userHelpers';
import {
  PROFILE_PHOTO_IMAGE_FIELDS,
  profilePhotoVariantParams,
} from '../../util/profileImageVariants';

/**
 * Find a coach (/s): every published session in one listings query, with its author and her photo.
 * Everything else the page does (grouping by coach, the chips, the filters) happens in the browser on
 * this one answer, so tapping a chip costs nothing. A request returns at most 100 listings, so with
 * more than that the remaining pages are fetched too (all at once, after the first says how many
 * there are): no session is ever left out. Each page is one more query, 5 API credits.
 * At most MAX_PAGES pages are read, a guard against a runaway count, not a limit anyone should meet.
 *
 * The router calls `loadData` on every change of the address, and every chip changes the address, so
 * the thunk's `condition` skips the request when the sessions are already here (this includes the
 * browser's first call after the server has rendered the page).
 */

export const PER_PAGE = 100;
export const MAX_PAGES = 20;
// A visitor who leaves the page open and comes back gets a fresh list after this long.
export const REUSE_FOR_MS = 5 * 60 * 1000;

export const sessionsQueryParams = (page = 1) => ({
  perPage: PER_PAGE,
  page,
  include: ['author', 'author.profileImage'],
  'fields.listing': ['title', 'state', 'deleted', 'price', 'publicData'],
  'fields.user': ['profile.displayName', 'profile.abbreviatedName', 'profile.publicData'],
  'fields.image': PROFILE_PHOTO_IMAGE_FIELDS,
  ...profilePhotoVariantParams(),
});

const loadSessionsPayloadCreator = async (
  { config },
  { dispatch, extra: sdk, rejectWithValue }
) => {
  try {
    const listingFields = config?.listing?.listingFields;
    const first = await sdk.listings.query(sessionsQueryParams(1));
    dispatch(addMarketplaceEntities(first, { listingFields }));
    const totalPages = first.data.meta?.totalPages || 1;
    if (totalPages > MAX_PAGES) {
      // eslint-disable-next-line no-console
      console.warn(`Find a coach: ${totalPages} pages of sessions, reading only ${MAX_PAGES}.`);
    }
    const rest = await Promise.all(
      Array.from({ length: Math.min(totalPages, MAX_PAGES) - 1 }, (_, i) =>
        sdk.listings.query(sessionsQueryParams(i + 2))
      )
    );
    rest.forEach(response => dispatch(addMarketplaceEntities(response, { listingFields })));
    // A session published while the pages were being read can appear on two of them.
    const ids = [first, ...rest].flatMap(response => response.data.data.map(l => l.id));
    return ids.filter((id, i) => ids.findIndex(other => other.uuid === id.uuid) === i);
  } catch (e) {
    return rejectWithValue(storableError(e));
  }
};

export const loadSessions = createAsyncThunk(
  'FindACoachPage/loadSessions',
  loadSessionsPayloadCreator,
  {
    condition: (_, { getState }) => {
      const { inProgress, loadedAt } = getState().FindACoachPage || {};
      return !inProgress && !(loadedAt && Date.now() - loadedAt < REUSE_FOR_MS);
    },
  }
);

const slice = createSlice({
  name: 'FindACoachPage',
  initialState: { sessionIds: [], loadedAt: null, inProgress: false, error: null },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadSessions.pending, state => {
        state.inProgress = true;
        state.error = null;
      })
      .addCase(loadSessions.fulfilled, (state, action) => {
        state.sessionIds = action.payload;
        state.loadedAt = Date.now();
        state.inProgress = false;
      })
      .addCase(loadSessions.rejected, (state, action) => {
        state.inProgress = false;
        state.error = action.payload || storableError(action.error);
      });
  },
});

export default slice.reducer;

export const loadData = (params, search, config) => (dispatch, getState) => {
  // Same rule as the template's search page: a private marketplace shows nothing to people who may
  // not look yet.
  const currentUser = getState().user?.currentUser;
  const isPrivate = config?.accessControl?.marketplace?.private === true;
  const canFetch =
    !isPrivate ||
    (currentUser && isUserAuthorized(currentUser) && hasPermissionToViewData(currentUser));
  if (!canFetch) {
    return Promise.resolve();
  }
  return dispatch(loadSessions({ config }));
};
