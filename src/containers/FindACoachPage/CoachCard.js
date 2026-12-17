import React, { useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../util/reactIntl';
import { types as sdkTypes } from '../../util/sdkLoader';
import { formatMoney } from '../../util/currency';
import { userDisplayNameAsString } from '../../util/data';
import { profileRoute, sessionRoute } from '../../util/slugLinks';
import { CoachPhoto, NamedLink } from '../../components';
import { cardPrice } from '../../components/SessionCard/SessionCard';
import { CERTIFICATIONS_KEY, COACH_TITLE_KEY } from '../ListingPage/SessionPage/coachFields';
import {
  firstNameOf,
  formatShortDay,
  hasText,
  optionLabels,
  reviewScore,
  splitAfterLastComma,
} from '../ListingPage/SessionPage/sessionPageHelpers';
import { EXPERIENCE_KEYS } from './findACoachHelpers';

import css from './CoachCard.module.css';

const { Money } = sdkTypes;

// Card colours, in the design's order (docs/design/find-a-coach/, CoachFirst): the card, then the
// colour of the text on it. Tags cycle pink, orange, cream, periwinkle after the client's picks.
export const CARD_TONES = ['maroon', 'forest', 'periwinkle', 'lavender'];
const TAG_TONES = ['pink', 'orange', 'cream', 'periwinkle'];
export const MAX_CARD_TAGS = 5;

const Tick = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12l5 5 9-10" />
  </svg>
);

const Star = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z" />
  </svg>
);

// The design's own "next available" glyph: a calendar with a star (docs/design/find-a-coach/).
const CalendarStar = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="18"
    height="18"
    viewBox="0 0 400 400"
    fill="currentColor"
  >
    <path d="M138.23,97.16h125.81v-26.8c0-3.33,10.94-4.33,10.94,1.09v25.71h34.46c12.61,0,28.6,17.49,28.87,30.2-3.09,55.69,4.52,116.59.16,171.68-1.26,15.89-10.97,28.58-26.68,32.4l-220.06.94c-17.92-2.87-28.73-16.74-30.12-34.43,3.64-54.37-4.74-114.85.06-168.5,1.22-13.69,14.15-32.29,28.97-32.29h36.65v-26.8c0-3.57,10.94-3.57,10.94,0v26.8ZM127.29,108.1h-34.46c-6.6,0-19.14,11.64-19.14,18.05v25.71h253.81v-22.43c0-8.01-12.05-21.33-20.24-21.33h-32.27v21.33c0,3.8-10.94,5.53-10.94,0v-21.33h-125.81v21.33c0,.98-4.06,4.07-5.96,3.89-1.38-.13-4.98-3.32-4.98-3.89v-21.33ZM327.49,162.8H73.69v139.48c0,7,10.66,17.78,18.02,18.08l219.4-.54c7.63-1.94,16.38-13.08,16.38-20.82v-136.2Z" />
    <path d="M204.05,183.91c3.95,3.29,13.49,33.09,15.8,34.5,7.67,2.31,36.73,1.18,41.35,5.14,2.08,1.79,2.58,4.75,2.04,7.36-1.28,6.22-25.25,20.49-29.84,27-1.14,3.05,6.36,27.73,6.94,33.54.56,5.65-.8,11.31-7.81,10.1-7.21-1.25-28.13-18.01-33.1-18.01l-31.5,17.35c-2.57,1.85-7.77.09-8.98-2.44-3.28-6.85,7.42-31.93,6.97-40.81-.99-3.56-25.19-18.75-28.36-24.23-2-3.45-1.05-10.11,3.01-11.33,8.45-2.54,33.03-.58,38.6-4.06l15.6-34.17c2.57-1.76,6.82-1.99,9.27.04ZM245.93,231.73c-7.6-1.69-26.23-.1-32.15-3.42-4.55-2.55-12.75-28.33-14.35-28.33-3.47,5.12-10.04,26.86-14.78,28.99l-31.72,3.3,24.73,21.3-6.11,32.85,27.89-15.24,27.89,15.24-5.24-33.14,23.85-21.55Z" />
  </svg>
);

const Arrow = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Chevron = ({ open }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
  </svg>
);

/** "From $60": the cheapest length, without ".00". Null with no price. */
const priceText = (intl, listing) => {
  const price = cardPrice(listing);
  return price
    ? formatMoney(intl, new Money(price.amount, price.currency)).replace(/\.00$/, '')
    : null;
};

/**
 * The tags floating round her photo: the client's picks first (chartreuse, with a tick), then the
 * rest of her lived experience, at most MAX_CARD_TAGS. Only experience the page offers as a chip is
 * shown, in the same words as the chips.
 */
export const cardTags = ({ traits, matchedPicks, labelFor, max = MAX_CARD_TAGS }) => {
  const rest = EXPERIENCE_KEYS.filter(k => traits.includes(k) && !matchedPicks.includes(k));
  return [
    ...matchedPicks.map(key => ({ key, picked: true })),
    ...rest.map(key => ({ key, picked: false })),
  ]
    .map(tag => ({ ...tag, label: labelFor(tag.key) }))
    .filter(tag => hasText(tag.label))
    .slice(0, max);
};

/**
 * One coach: her photo with her lived-experience tags on its edges, her name and what she is like to
 * work with, and "Your best fit", the session of hers that matched with the soonest free time, with
 * the rest of her sessions behind a disclosure. Values are the design's
 * (docs/design/find-a-coach/, CoachFirst and CoachFirstPhone).
 *
 * @param {Object} props
 * @param {Object} props.entry from matchCoaches: `{coach, best, others, traits, matchedPicks}`
 * @param {number} props.index the card's place in the list, for its colour
 * @param {Function} props.labelFor `key => label` for lived-experience tags
 * @param {Array} props.userFields the user field configs, for the credential's label
 * @param {Array} props.categories the Console categories, for the labels in "more sessions"
 * @param {Object} [props.nextAvailable] `{listingId: epochMs|null}`
 * @param {number[]} [props.ratings] her clients' ratings; absent while they load
 */
const CoachCard = props => {
  const { entry, index, labelFor, userFields, categories, nextAvailable, ratings } = props;
  const { coach, best, others, traits, matchedPicks } = entry;
  const intl = useIntl();
  const [open, setOpen] = useState(false);

  const author = coach.author;
  const publicData = author?.attributes?.profile?.publicData || {};
  const displayName = userDisplayNameAsString(author, '');
  const firstName = firstNameOf(displayName) || displayName;
  const tone = CARD_TONES[index % CARD_TONES.length];
  const title = hasText(publicData[COACH_TITLE_KEY]) ? publicData[COACH_TITLE_KEY].trim() : null;
  const credential = optionLabels(
    userFields,
    CERTIFICATIONS_KEY,
    publicData[CERTIFICATIONS_KEY]
  )[0];
  const tags = cardTags({ traits, matchedPicks, labelFor });
  const profile = profileRoute(author);

  // The trust line: known only once her ratings have arrived (a "New to Revie" shown while they
  // load would be wrong for a coach who has reviews).
  const score = ratings
    ? reviewScore(ratings.map(rating => ({ attributes: { type: 'ofProvider', rating } })))
    : null;

  const nextStart = best ? nextAvailable?.[best.id.uuid] : null;
  const bestRoute = best ? sessionRoute(best) : null;
  const bestTitle = best ? splitAfterLastComma(best.attributes.title) : null;
  const bestPrice = best ? priceText(intl, best) : null;
  const bestPriceIsFrom = best ? !!cardPrice(best)?.isFrom : false;

  const categoryLabel = listing => {
    const id = listing.attributes?.publicData?.categoryLevel1;
    return (categories || []).find(c => c.id === id)?.name || null;
  };

  return (
    <article className={classNames(css.card, css[tone])} data-testid="coach-card" data-tone={tone}>
      <div className={css.photoBox}>
        <CoachPhoto
          className={css.photo}
          image={author?.profileImage}
          name={displayName}
          sizes="(min-width: 761px) 250px, 200px"
        />
        {tags.length > 0 ? (
          <ul
            className={css.tags}
            aria-label={intl.formatMessage(
              { id: 'FindACoach.livedExperienceOf' },
              { name: firstName }
            )}
            data-testid="coach-card-tags"
          >
            {tags.map((tag, i) => (
              <li
                key={tag.key}
                className={classNames(
                  css.tag,
                  css[`place${i + 1}`],
                  tag.picked
                    ? css.tagPicked
                    : css[`tagTone_${TAG_TONES[(i - matchedPicks.length) % TAG_TONES.length]}`]
                )}
                data-picked={tag.picked ? 'true' : 'false'}
              >
                {tag.picked ? <Tick /> : null}
                {tag.label}
                {tag.picked ? (
                  <span className={css.visuallyHidden}>
                    {' '}
                    <FormattedMessage id="FindACoach.tagMatches" />
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className={css.body}>
        <div className={css.who}>
          <NamedLink {...profile} className={css.name}>
            {displayName}
          </NamedLink>
          {title ? <span className={css.title}>{title}</span> : null}
          <div className={css.trust}>
            {score ? (
              <span className={css.rating} data-testid="coach-card-trust">
                <Star />
                {score.average ? (
                  <FormattedMessage
                    id="FindACoach.ratingAndCount"
                    values={{
                      rating: score.average,
                      count: score.count,
                      b: chunks => <b>{chunks}</b>,
                    }}
                  />
                ) : score.count > 0 ? (
                  <FormattedMessage
                    id="SessionPage.reviewCountBadge"
                    values={{ count: score.count }}
                  />
                ) : (
                  <FormattedMessage id="SessionPage.newToRevie" />
                )}
              </span>
            ) : null}
            {credential ? <span className={css.credential}>{credential}</span> : null}
          </div>
          <NamedLink {...profile} className={css.profileLink}>
            <FormattedMessage id="FindACoach.seeProfile" values={{ name: firstName }} />
          </NamedLink>
        </div>

        {best ? (
          <div className={css.bestFit} data-testid="coach-card-best-fit">
            <span className={css.bestFitLabel}>
              <FormattedMessage id="FindACoach.bestFit" />
            </span>
            <NamedLink {...bestRoute} className={css.bestTitle}>
              {bestTitle.lead}
              <b>{bestTitle.bold}</b>
            </NamedLink>
            {bestPrice ? (
              <span className={css.price} data-testid="coach-card-price">
                {bestPriceIsFrom ? (
                  <FormattedMessage id="FindACoach.from" values={{ price: bestPrice }} />
                ) : (
                  bestPrice
                )}
              </span>
            ) : null}
            {Number.isFinite(nextStart) ? (
              <span className={css.next} data-testid="coach-card-next">
                <CalendarStar />
                <span>
                  <FormattedMessage
                    id="FindACoach.nextAvailable"
                    values={{
                      day: formatShortDay(nextStart, intl.locale),
                      b: chunks => <b>{chunks}</b>,
                    }}
                  />
                </span>
              </span>
            ) : null}
            <NamedLink {...bestRoute} className={css.seeTimes}>
              <FormattedMessage id="FindACoach.seeTimes" />
            </NamedLink>

            {others.length > 0 ? (
              <>
                <div className={css.rule} />
                <button
                  type="button"
                  className={css.moreToggle}
                  aria-expanded={open}
                  onClick={() => setOpen(v => !v)}
                >
                  <FormattedMessage
                    id="FindACoach.moreSessions"
                    values={{ count: others.length, name: firstName }}
                  />
                  <Chevron open={open} />
                </button>
                {open ? (
                  <ul className={css.moreList} data-testid="coach-card-more">
                    {others.map(listing => {
                      const route = sessionRoute(listing);
                      const split = splitAfterLastComma(listing.attributes.title);
                      const label = categoryLabel(listing);
                      const price = priceText(intl, listing);
                      return (
                        <li key={listing.id.uuid}>
                          <NamedLink {...route} className={css.moreRow}>
                            <span className={css.moreText}>
                              {label ? <span className={css.moreCategory}>{label}</span> : null}
                              <span className={css.moreTitle}>
                                {split.lead}
                                <b>{split.bold}</b>
                              </span>
                              {price ? (
                                <span className={css.morePrice}>
                                  <b>
                                    {cardPrice(listing)?.isFrom ? (
                                      <FormattedMessage id="FindACoach.from" values={{ price }} />
                                    ) : (
                                      price
                                    )}
                                  </b>
                                </span>
                              ) : null}
                            </span>
                            <span aria-hidden="true" className={css.moreGo}>
                              <Arrow />
                            </span>
                          </NamedLink>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
};

export default CoachCard;
