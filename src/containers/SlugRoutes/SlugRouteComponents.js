import React from 'react';
import { useSelector } from 'react-redux';

import NotFoundPage from '../NotFoundPage/NotFoundPage';
import { NamedRedirect } from '../../components';
import { sessionKey } from '../../ducks/slugs.duck';

/**
 * The two routes for readable addresses. Each reads the id the slug stands for from state (put there
 * by the server on a page load, or by the loader when clicking through) and renders the existing
 * page with the params that page already expects (`id`, and `slug` for a session), so neither page
 * knows its address changed.
 *
 * An address nobody has shows the not-found page. A slug that is no longer her current one (a coach
 * or session was renamed) is redirected to the current address: on a page load the server already
 * did that with a 301 (server/api/slugs/redirects.js); this covers clicking an old link inside the app.
 */

/** @param {Object} props.Page the page to render (given by the route's `extraProps`) */
export const CoachProfileRoute = props => {
  const { Page, params, staticContext } = props;
  const found = useSelector(state => state.slugs.coach[params.coachSlug]);

  if (found === undefined) return null; // still looking it up
  if (found === null) return <NotFoundPage staticContext={staticContext} />;
  if (found.coachSlug !== params.coachSlug) {
    return <NamedRedirect name="CoachProfilePage" params={{ coachSlug: found.coachSlug }} />;
  }
  return <Page {...props} params={{ ...params, id: found.userId }} />;
};

export const CoachSessionRoute = props => {
  const { Page, params, staticContext } = props;
  const found = useSelector(
    state => state.slugs.session[sessionKey(params.coachSlug, params.sessionSlug)]
  );

  if (found === undefined) return null;
  if (found === null) return <NotFoundPage staticContext={staticContext} />;
  if (found.coachSlug !== params.coachSlug || found.sessionSlug !== params.sessionSlug) {
    return (
      <NamedRedirect
        name="CoachSessionPage"
        params={{ coachSlug: found.coachSlug, sessionSlug: found.sessionSlug }}
      />
    );
  }
  return <Page {...props} params={{ ...params, id: found.listingId, slug: found.sessionSlug }} />;
};
