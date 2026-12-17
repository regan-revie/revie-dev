import { useEffect, useState } from 'react';

import { findACoachDetails } from '../../util/api';

/**
 * When each session is next free and how each coach is rated, for the sessions and coaches on the
 * page: one request to our own server, which remembers the answers (see
 * server/api/findACoach/details.js), made once per set of sessions and never repeated by polling.
 *
 * Resolves to null while loading. If the request fails the page still works: it resolves to empty
 * answers, so no date or rating is shown (a missing fact is left out, never guessed).
 *
 * Browser only: it runs in an effect, so server-side rendering shows no dates and the browser fills
 * them in.
 *
 * @param {string[]} sessionIds
 * @param {string[]} coachIds
 * @returns {{nextAvailable: Object, ratings: Object}|null}
 */
const useCoachDetails = (sessionIds, coachIds) => {
  const [details, setDetails] = useState(null);
  const key = `${sessionIds.join(',')}|${coachIds.join(',')}`;

  useEffect(() => {
    if (sessionIds.length === 0 && coachIds.length === 0) {
      setDetails(null);
      return undefined;
    }
    let cancelled = false;
    findACoachDetails({ sessionIds, coachIds })
      .then(response => {
        if (!cancelled) {
          setDetails({
            nextAvailable: response?.nextAvailable || {},
            ratings: response?.ratings || {},
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetails({ nextAvailable: {}, ratings: {}, failed: true });
        }
      });
    return () => {
      cancelled = true;
    };
    // `key` stands for the two lists: same ids, same answer, no second request.
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return details;
};

export default useCoachDetails;
