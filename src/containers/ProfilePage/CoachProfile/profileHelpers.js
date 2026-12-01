import { hasText, optionLabels } from '../../ListingPage/SessionPage/sessionPageHelpers';

/**
 * Small decisions the coach profile page makes, kept apart from the markup so they can be tested.
 */

export const COACH_USER_TYPE = 'coach';

/** Whether the user is a coach: only coaches get the redesigned profile page. */
export const isCoachProfile = user =>
  user?.attributes?.profile?.publicData?.userType === COACH_USER_TYPE;

/**
 * The words a coach's pronouns give the page's sentences. she/her and he/him as set; anything else
 * (they/them, she/they, he/they, other, or none) reads "they". `select` is the ICU key for messages
 * that need a whole phrase per pronoun ("How she coaches" / "How they coach").
 */
export const pronounForms = pronounsKey =>
  pronounsKey === 'she-her'
    ? { select: 'she', possessive: 'her', object: 'her' }
    : pronounsKey === 'he-him'
    ? { select: 'he', possessive: 'his', object: 'him' }
    : { select: 'they', possessive: 'their', object: 'them' };

const clean = value => (typeof value === 'string' ? value.trim() : '');

/** Paragraphs of a bio, split on blank lines. */
export const bioParagraphs = bio =>
  clean(bio)
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);

/** The first two paragraphs of the bio, and the rest (behind "Read {name}'s story"). */
export const splitBio = (bio, shownCount = 2) => {
  const paragraphs = bioParagraphs(bio);
  return { shown: paragraphs.slice(0, shownCount), rest: paragraphs.slice(shownCount) };
};

const MAX_INTRO_LENGTH = 220;

/**
 * The hero's one-line intro: the first sentence of the bio. A bio with no full stop is used as it is
 * up to a limit and then cut at a word with an ellipsis, so a long unpunctuated bio never fills the hero.
 */
export const firstSentence = bio => {
  const firstParagraph = bioParagraphs(bio)[0];
  if (!firstParagraph) return null;
  const sentence = firstParagraph.split(/(?<=[.!?…])\s+/)[0];
  if (sentence.length <= MAX_INTRO_LENGTH) return sentence;
  const cut = sentence.slice(0, MAX_INTRO_LENGTH);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,;:.]+$/, '')}…`;
};

/** The sessions that get a card: published and open for calendar booking. */
export const bookableSessions = listings =>
  (listings || []).filter(
    l =>
      l?.attributes?.state === 'published' &&
      !l.attributes.deleted &&
      l.attributes.publicData?.calendarBookingEnabled === true
  );

const REVIEW_TYPE_OF_PROVIDER = 'ofProvider';

/** Only clients' reviews of the coach (not the coach's reviews of clients she has booked). */
export const reviewsOfCoach = reviews =>
  (reviews || []).filter(r => r?.attributes?.type === REVIEW_TYPE_OF_PROVIDER);

/** Newest first. */
export const newestFirst = reviews =>
  [...(reviews || [])].sort(
    (a, b) => new Date(b.attributes.createdAt) - new Date(a.attributes.createdAt)
  );

export const REVIEWS_SHOWN = 3;

/** The labels a user field's selected options show as, joined for a quick fact ("English, Spanish"). */
export const joinedLabels = (userFields, key, selected, separator = ', ') =>
  optionLabels(userFields, key, selected).join(separator);

export { hasText };
