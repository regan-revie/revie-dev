import { useEffect, useState } from 'react';

import { findACoachDetails } from '../../util/api';

// The most ids the server takes in one request (server/api/findACoach/details.js, MAX_IDS).
export const IDS_PER_REQUEST = 100;

const chunk = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, (i + 1) * size)
  );

/** The requests to make: sessions and coaches split into pieces of at most IDS_PER_REQUEST. */
export const requestsFor = (sessionIds, coachIds) => {
  const sessions = chunk(sessionIds, IDS_PER_REQUEST);
  const coaches = chunk(coachIds, IDS_PER_REQUEST);
  return Array.from({ length: Math.max(sessions.length, coaches.length) }, (_, i) => ({
    sessionIds: sessions[i] || [],
    coachIds: coaches[i] || [],
  }));
};

/**
 * When each session is next free and how each coach is rated, for the sessions and coaches on the
 * page: one request to our own server, which remembers the answers (see
 * server/api/findACoach/details.js), made once per set of sessions and never repeated by polling.
 *
 * The server answers for at most 100 ids at a time (and a longer address would not fit in a request
 * line), so with more sessions than that the ids go in several requests at once, which are merged.
 * They are all answered from the server's memory, so more requests cost no more API credits.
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
    Promise.all(requestsFor(sessionIds, coachIds).map(findACoachDetails))
      .then(responses => {
        if (!cancelled) {
          setDetails({
            nextAvailable: Object.assign({}, ...responses.map(r => r?.nextAvailable || {})),
            ratings: Object.assign({}, ...responses.map(r => r?.ratings || {})),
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
