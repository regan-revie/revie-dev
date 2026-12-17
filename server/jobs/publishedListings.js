/**
 * One "all published listings, with their authors" query for every background loop that needs it.
 *
 * The reconcile, coach-traits and slug loops each used to run this same Sharetribe query on their own
 * clock, three times a minute. Every query is a "heavy read" worth 5 API credits whatever it returns,
 * so that was 648,000 of the 1,000,000 credits a month's plan includes, spent on asking one question
 * three times. The three loops keep their own timers (a slow Nylas call in one must not hold up the
 * others) but fire within seconds of each other, so whichever comes first fetches and the rest reuse
 * the answer.
 *
 * The answer is shared, not copied: a loop must only read it. A loop that is a little behind sees
 * listings up to `maxAgeMs` old, which is harmless here: each loop compares only the fields it owns
 * and writes them with partial updates, so none can overwrite another's work from a stale copy.
 * Scripts and the backfills do not use this; they always query fresh.
 */

const { publishedListingsByCoach } = require('../api/coachTraits/backfill');

/**
 * @param {object} [options]
 * @param {number} [options.maxAgeMs] how long an answer is reused, from the moment its query started
 * @param {Function} [options.now] clock, for tests
 * @param {Function} [options.fetchAll] `sdk => Promise<Map>`, for tests
 * @returns {Function} `(sdk, {maxAgeMs}?) => Promise<Map(userId -> {author, listings})>`. A caller that can
 *   live with an older answer passes its own `maxAgeMs`. `.prime(map)` stores an answer somebody else
 *   fetched, so this fetcher's next callers reuse it.
 */
const createSharedListingsFetcher = ({
  maxAgeMs = 60 * 1000,
  now = Date.now,
  fetchAll = publishedListingsByCoach,
} = {}) => {
  let latest = null; // { at, promise }

  const fetcher = (sdk, options = {}) => {
    const reuseFor = options.maxAgeMs ?? maxAgeMs;
    if (latest && now() - latest.at < reuseFor) return latest.promise;

    const entry = { at: now(), promise: null };
    // A failed query is not remembered: the next caller asks again. Callers already waiting on this
    // one all see the failure, as they would have seen it from their own query.
    entry.promise = fetchAll(sdk).catch(error => {
      if (latest === entry) latest = null;
      throw error;
    });
    latest = entry;
    return entry.promise;
  };

  fetcher.prime = answer => {
    latest = { at: now(), promise: Promise.resolve(answer) };
  };
  return fetcher;
};

module.exports = { createSharedListingsFetcher };
