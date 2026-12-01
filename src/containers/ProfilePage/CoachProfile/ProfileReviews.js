import React, { useState } from 'react';

import { FormattedMessage, useIntl } from '../../../util/reactIntl';
import { userDisplayNameAsString } from '../../../util/data';
import {
  firstNameOf,
  reviewScore,
  splitAfterLastComma,
} from '../../ListingPage/SessionPage/sessionPageHelpers';

import { newestFirst, REVIEWS_SHOWN } from './profileHelpers';
import { StarIcon } from './ProfileIcons';

import css from './CoachProfile.module.css';

const ReviewCard = ({ review }) => {
  const intl = useIntl();
  const { rating, content, createdAt } = review.attributes;
  const monthYear = intl.formatDate(createdAt, { month: 'short', year: 'numeric' });
  const authorName = firstNameOf(userDisplayNameAsString(review.author, ''));
  // The session reviewed, where the API told us (the title up to its last comma, as the cards read it).
  const sessionTitle = review.listing?.attributes?.title;
  const session = sessionTitle
    ? (splitAfterLastComma(sessionTitle).lead || sessionTitle).replace(/[\s,]+$/, '')
    : null;

  return (
    <figure className={css.reviewCard} data-testid="review-card">
      <div
        role="img"
        aria-label={intl.formatMessage({ id: 'SessionPage.ratingOutOfFive' }, { rating })}
        className={css.stars}
      >
        {[1, 2, 3, 4, 5].map(n => (
          <StarIcon key={n} size={16} filled={n <= rating} />
        ))}
      </div>
      <blockquote className={css.reviewQuote}>“{content}”</blockquote>
      <figcaption className={css.reviewCaption}>
        <b>{authorName || intl.formatMessage({ id: 'CoachProfile.anonymousClient' })}</b>
        <span className={css.reviewMeta}>{session ? `${session} · ${monthYear}` : monthYear}</span>
      </figcaption>
    </figure>
  );
};

/**
 * "What her clients say.": only once she has at least one review (clients' reviews of her; the
 * caller has already left out the ones she wrote). The average is shown from three reviews, with one
 * or two the cards stand alone (`reviewScore`). The three newest, and "See all N reviews" for the rest.
 */
const ProfileReviews = ({ reviews, possessive }) => {
  const [showAll, setShowAll] = useState(false);
  if (!reviews || reviews.length === 0) {
    return null;
  }
  const sorted = newestFirst(reviews);
  const shown = showAll ? sorted : sorted.slice(0, REVIEWS_SHOWN);
  const { average, count } = reviewScore(reviews);

  return (
    <section
      id="reviews"
      className={css.reviews}
      aria-labelledby="coach-reviews-heading"
      data-testid="profile-reviews"
    >
      <div className={css.reviewsInner}>
        <div className={css.reviewsHeader}>
          <h2 id="coach-reviews-heading" className={css.headline}>
            <FormattedMessage
              id="CoachProfile.reviewsHeading"
              values={{ possessive, b: chunks => <b>{chunks}</b> }}
            />
          </h2>
          {average ? (
            <div className={css.average} data-testid="reviews-average">
              <span className={css.averageNumber}>{average}</span>
              <span>
                <FormattedMessage id="SessionPage.fromReviews" values={{ count }} />
              </span>
            </div>
          ) : null}
        </div>
        <div className={css.reviewGrid}>
          {shown.map(review => (
            <ReviewCard key={review.id.uuid} review={review} />
          ))}
        </div>
        {sorted.length > REVIEWS_SHOWN ? (
          <button
            type="button"
            className={css.reviewsButton}
            onClick={() => setShowAll(!showAll)}
            aria-expanded={showAll}
          >
            <FormattedMessage
              id={showAll ? 'SessionPage.showFewerReviews' : 'SessionPage.seeAllReviews'}
              values={{ count }}
            />
          </button>
        ) : null}
      </div>
    </section>
  );
};

export default ProfileReviews;
