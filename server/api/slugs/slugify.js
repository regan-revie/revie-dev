/**
 * Making readable URL names ("slugs") for coaches and sessions. Pure functions, no database.
 *
 *   a coach          /coach/maya-r            her public display name ("Maya R." -> maya-r, "Dev" -> dev)
 *   one of her sessions  /coach/maya-r/get-clear-on-your-next-career-move
 *
 * Both are lowercase, accents removed, anything that is not a letter or digit turned into a single
 * hyphen. A clash with someone else's (two Maya R.) gets -2, -3: that part needs the database, so it
 * lives in ensure.js; this file only makes the name the slug starts from.
 *
 * Kept free of anything Revie-specific on purpose: the client never makes slugs (the server stores the
 * result on the coach and listing), so there is exactly one place that decides what a slug looks like.
 */

// Letters that have no accent to strip but still have an everyday plain spelling.
const SPECIAL_LETTERS = {
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ł: 'l',
  ı: 'i',
};

/**
 * "Zoë" -> "zoe", "Åsa" -> "asa", "O'Brien" -> "o-brien", "Ñandú" -> "nandu". Anything left that is
 * not a-z or 0-9 (other scripts, symbols, emoji) is dropped as a separator, so a name written only
 * in such characters gives an empty string and the caller falls back.
 */
const toAscii = text =>
  String(text == null ? '' : text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ßæœøđðþłı]/g, ch => SPECIAL_LETTERS[ch] || '');

const slugFromWords = text =>
  toAscii(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// How long a session slug may get. Cut at a word boundary, never mid-word.
const MAX_SESSION_SLUG_LENGTH = 60;

const clip = (slug, max) => {
  if (slug.length <= max) return slug;
  const cut = slug.slice(0, max);
  const lastHyphen = cut.lastIndexOf('-');
  return (lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/, '');
};

// How long a coach slug may get (a display name can be a studio's whole name).
const MAX_COACH_SLUG_LENGTH = 60;

/**
 * First name, then the initial of the last name ("Maya", "Roberts" -> maya-r). Only used when a coach
 * has no display name to build her slug from. Returns '' when neither gives a usable letter.
 */
const firstNameAndInitialBase = (firstName, lastName) => {
  // Only the first word of the first name ("Mary Jane" -> mary), and the first letter of the last
  // name's own first letter ("de la Cruz" -> d; the initial is of what the coach typed, not of the
  // "real" surname, which we cannot know).
  const first = slugFromWords(String(firstName || '').split(/\s+/)[0]);
  const lastLetter = slugFromWords(lastName).charAt(0);
  return [first, lastLetter].filter(Boolean).join('-');
};

/**
 * The slug a coach starts from: the public display name shown on her profile, as it is written
 * ("Dev" -> dev, "Julia S." -> julia-s, "Zoë Élan" -> zoe-elan). Only when there is no display name,
 * or it has no usable letters, does it fall back to first name + last initial. Returns '' when none
 * of them gives a usable letter (the caller then falls back to 'coach').
 */
const coachSlugBase = ({ displayName, firstName, lastName } = {}) =>
  clip(slugFromWords(displayName), MAX_COACH_SLUG_LENGTH) ||
  firstNameAndInitialBase(firstName, lastName);

/** The slug a session starts from: its title. '' when the title has no usable letters. */
const sessionSlugBase = title => clip(slugFromWords(title), MAX_SESSION_SLUG_LENGTH);

const FALLBACKS = { coach: 'coach', session: 'session' };

/**
 * Whether `slug` is `base` or `base-2`, `base-3`... In other words: still the right slug for a name
 * whose base is `base`, even though a clash once pushed it to a number.
 */
const isVariantOf = (slug, base) => {
  if (!slug || !base) return false;
  if (slug === base) return true;
  return slug.startsWith(`${base}-`) && /^[0-9]+$/.test(slug.slice(base.length + 1));
};

/** `base`, then `base-2`, `base-3`... until `isTaken` says no. */
const firstFreeSlug = async (base, isTaken) => {
  if (!(await isTaken(base))) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base}-${n}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await isTaken(candidate))) return candidate;
  }
};

module.exports = {
  toAscii,
  slugFromWords,
  coachSlugBase,
  firstNameAndInitialBase,
  sessionSlugBase,
  isVariantOf,
  firstFreeSlug,
  FALLBACKS,
  MAX_SESSION_SLUG_LENGTH,
  MAX_COACH_SLUG_LENGTH,
};
