/**
 * Giving a coach and each of her sessions their slug, and keeping it right when a name changes.
 *
 * The rule, for both: work out the slug the current name asks for (its "base"). If the one we
 * already have is that base, or that base pushed to -2/-3 by a clash, nothing changes. Otherwise
 * it is a rename: pick the first free slug for the new base (reusing one she had before if it fits),
 * make it the current one, and leave every earlier slug in place so its links keep redirecting.
 */

const {
  coachSlugBase,
  sessionSlugBase,
  isVariantOf,
  firstFreeSlug,
  FALLBACKS,
} = require('./slugify');

const MAX_CLAIM_TRIES = 5;

/**
 * The coach's slug starts from her public display name (slugify.js). Changing the display name, or
 * the first time this runs for a coach whose slug was made another way, is a rename: the new slug
 * becomes the current one and the old one stays and redirects.
 *
 * @returns {Promise<{slug: string, changed: boolean, renamed: boolean, previous: string|null}>}
 *   `changed` is true when the current slug is not the one we had (new, or renamed); `renamed` when
 *   she had one before, and `previous` is that one.
 */
const ensureCoachSlug = async ({ store, userId, displayName, firstName, lastName }) => {
  const base = coachSlugBase({ displayName, firstName, lastName }) || FALLBACKS.coach;
  const current = await store.getCurrentCoachSlug(userId);
  if (current && isVariantOf(current, base)) {
    return { slug: current, changed: false, renamed: false, previous: current };
  }

  // A name she once had, now back (Maya R. -> Maya S. -> Maya R.): take the old slug back.
  const earlier = (await store.coachSlugsOfUser(userId)).find(s => isVariantOf(s, base));
  if (earlier && (await store.claimCoachSlug(userId, earlier))) {
    return { slug: earlier, changed: true, renamed: Boolean(current), previous: current };
  }

  for (let attempt = 0; attempt < MAX_CLAIM_TRIES; attempt += 1) {
    // eslint-disable-next-line no-await-in-loop
    const slug = await firstFreeSlug(base, async s => Boolean(await store.coachSlugOwner(s)));
    // eslint-disable-next-line no-await-in-loop
    if (await store.claimCoachSlug(userId, slug)) {
      return { slug, changed: true, renamed: Boolean(current), previous: current };
    }
  }
  throw new Error(`could not find a free coach slug for ${base}`);
};

/** The same for one session, unique within the coach. */
const ensureSessionSlug = async ({ store, coachUserId, listingId, title }) => {
  const base = sessionSlugBase(title) || FALLBACKS.session;
  const current = await store.getCurrentSessionSlug(listingId);
  if (current && isVariantOf(current, base)) {
    return { slug: current, changed: false, renamed: false };
  }

  const earlier = (await store.sessionSlugsOfListing(listingId)).find(s => isVariantOf(s, base));
  if (earlier && (await store.claimSessionSlug(coachUserId, listingId, earlier))) {
    return { slug: earlier, changed: true, renamed: Boolean(current) };
  }

  for (let attempt = 0; attempt < MAX_CLAIM_TRIES; attempt += 1) {
    // eslint-disable-next-line no-await-in-loop
    const slug = await firstFreeSlug(base, async s => {
      const owner = await store.sessionSlugOwner(coachUserId, s);
      return Boolean(owner) && owner !== listingId;
    });
    // eslint-disable-next-line no-await-in-loop
    if (await store.claimSessionSlug(coachUserId, listingId, slug)) {
      return { slug, changed: true, renamed: Boolean(current) };
    }
  }
  throw new Error(`could not find a free session slug for ${base}`);
};

module.exports = { ensureCoachSlug, ensureSessionSlug };
