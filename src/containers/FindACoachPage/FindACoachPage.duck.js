import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { addMarketplaceEntities } from '../../ducks/marketplaceData.duck';
import { storableError } from '../../util/errors';
import { hasPermissionToViewData, isUserAuthorized } from '../../util/userHelpers';
import {
  PROFILE_PHOTO_IMAGE_FIELDS,
  profilePhotoVariantParams,
} from '../../util/profileImageVariants';

/**
 * Find a coach (/s): every published session in ONE listings query, with its author and her photo.
 * Everything else the page does (grouping by coach, the chips, the filters) happens in the browser on
 * this one answer, so tapping a chip costs nothing. There are well under 100 sessions; a hundred is
 * the most one request can return, and the page says so in the log if that day ever comes.
 *
 * The router calls `loadData` on every change of the address, and every chip changes the address, so
 * the thunk's `condition` skips the request when the sessions are already here (this includes the
 * browser's first call after the server has rendered the page).
 */

export const MAX_SESSIONS = 100;
// A visitor who leaves the page open and comes back gets a fresh list after this long.
export const REUSE_FOR_MS = 5 * 60 * 1000;

export const sessionsQueryParams = () => ({
  perPage: MAX_SESSIONS,
  include: ['author', 'author.profileImage'],
  'fields.listing': ['title', 'state', 'deleted', 'price', 'publicData'],
  'fields.user': ['profile.displayName', 'profile.abbreviatedName', 'profile.publicData'],
  'fields.image': PROFILE_PHOTO_IMAGE_FIELDS,
  ...profilePhotoVariantParams(),
});

const loadSessionsPayloadCreator = ({ config }, { dispatch, extra: sdk, rejectWithValue }) =>
  sdk.listings
    .query(sessionsQueryParams())
    .then(response => {
      const meta = response.data.meta || {};
      if (meta.totalItems > MAX_SESSIONS) {
        // eslint-disable-next-line no-console
        console.warn(
          `Find a coach: ${meta.totalItems} sessions but only ${MAX_SESSIONS} were fetched. Add paging.`
        );
      }
      dispatch(addMarketplaceEntities(response, { listingFields: config?.listing?.listingFields }));
      return response.data.data.map(listing => listing.id);
    })
    .catch(e => rejectWithValue(storableError(e)));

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
