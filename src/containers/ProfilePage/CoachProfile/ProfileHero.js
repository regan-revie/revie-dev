import React from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../../util/reactIntl';
import { CoachPhoto, CopyLinkButton } from '../../../components';
import {
  CERTIFICATIONS_KEY,
  COACH_TITLE_KEY,
  LANGUAGES_KEY,
  LIVED_EXPERIENCE_KEY,
  LOCATION_KEY,
  PRONOUNS_KEY,
} from '../../ListingPage/SessionPage/coachFields';
import {
  capTags,
  hasText,
  optionLabels,
  reviewScore,
  tagColourAt,
} from '../../ListingPage/SessionPage/sessionPageHelpers';

import { firstSentence } from './profileHelpers';
import { MessageIcon, StarIcon } from './ProfileIcons';

import css from './CoachProfile.module.css';

// Up to six lived-experience tags float round the photo (the design's six places, in its colour order).
export const MAX_PROFILE_TAGS = 6;

/**
 * The maroon hero: the coach's sticker photo with her lived-experience tags on its edges, "Hi, I'm
 * {name}.", her title, badges, a one-line intro and the two buttons. Values are the approved
 * design's (docs/design/coach-profile/ Main and Phone).
 *
 * @param {Object} props
 * @param {Object} props.user the coach (user entity, with profileImage)
 * @param {string} props.firstName
 * @param {string} props.displayName
 * @param {Array} props.reviews clients' reviews of her
 * @param {Array} props.userFields user field configs, for option labels
 * @param {boolean} props.hasSessions whether any session is bookable (hides "See sessions" without)
 * @param {boolean} props.canMessage whether to show the Message button
 * @param {Function} props.onMessage
 * @param {Object} [props.ownLink] `{name, params}` of her readable address, set when it is her own
 *   profile: shows "Copy your link"
 */
const ProfileHero = props => {
  const {
    user,
    firstName,
    displayName,
    reviews,
    userFields,
    hasSessions,
    canMessage,
    onMessage,
    ownLink,
  } = props;
  const intl = useIntl();
  const profile = user?.attributes?.profile || {};
  const publicData = profile.publicData || {};

  const pronouns = optionLabels(userFields, PRONOUNS_KEY, publicData[PRONOUNS_KEY])[0];
  const coachTitle = hasText(publicData[COACH_TITLE_KEY])
    ? publicData[COACH_TITLE_KEY].trim()
    : null;
  const certification = optionLabels(
    userFields,
    CERTIFICATIONS_KEY,
    publicData[CERTIFICATIONS_KEY]
  )[0];
  const where = [
    optionLabels(userFields, LOCATION_KEY, publicData[LOCATION_KEY])[0],
    optionLabels(userFields, LANGUAGES_KEY, publicData[LANGUAGES_KEY]).join(', '),
  ]
    .filter(hasText)
    .join(' · ');
  const tags = capTags(
    optionLabels(userFields, LIVED_EXPERIENCE_KEY, publicData[LIVED_EXPERIENCE_KEY]),
    MAX_PROFILE_TAGS
  );
  const intro = firstSentence(profile.bio);
  const { average, count } = reviewScore(reviews);

  return (
    <section className={css.hero} aria-labelledby="coach-profile-title" data-testid="profile-hero">
      <div className={css.heroInner}>
        <div className={css.photoWrap}>
          <div className={css.photoBox}>
            <CoachPhoto
              className={css.photo}
              image={user?.profileImage}
              name={displayName}
              sizes="(min-width: 1024px) 300px, 190px"
            />
            {tags.shown.length > 0 ? (
              <ul
                className={css.floatingTags}
                aria-label={intl.formatMessage(
                  { id: 'CoachProfile.livedExperience' },
                  { name: firstName }
                )}
                data-testid="profile-tags"
              >
                {tags.shown.map((tag, i) => (
                  <li
                    key={`${tag}-${i}`}
                    className={classNames(
                      css.floatingTag,
                      css[`floating${i + 1}`],
                      css[`tone_${tagColourAt(i)}`]
                    )}
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className={css.heroText}>
          <div className={css.nameRow}>
            <h1 id="coach-profile-title" className={css.greeting}>
              <FormattedMessage
                id="CoachProfile.greeting"
                values={{ name: firstName, b: chunks => <b>{chunks}</b> }}
              />
            </h1>
            {pronouns ? <span className={css.pronouns}>{pronouns}</span> : null}
          </div>

          {coachTitle ? <div className={css.coachTitle}>{coachTitle}</div> : null}

          <div className={css.badges}>
            {count > 0 ? (
              <a href="#reviews" className={css.badge} data-testid="rating-badge">
                <StarIcon />
                {average ? (
                  <FormattedMessage
                    id="SessionPage.ratingBadge"
                    values={{ rating: average, count }}
                  />
                ) : (
                  <FormattedMessage id="SessionPage.reviewCountBadge" values={{ count }} />
                )}
              </a>
            ) : (
              <span className={css.badge} data-testid="new-badge">
                <StarIcon />
                <FormattedMessage id="SessionPage.newToRevie" />
              </span>
            )}
            {certification ? <span className={css.cert}>{certification}</span> : null}
            {where ? <span className={css.where}>{where}</span> : null}
          </div>

          {intro ? (
            <p className={css.intro} data-testid="profile-intro">
              {intro}
            </p>
          ) : null}

          <div className={css.heroButtons}>
            {hasSessions ? (
              <a href="#sessions" className={css.primaryButton} data-testid="see-sessions">
                <FormattedMessage id="CoachProfile.seeSessions" values={{ name: firstName }} />
              </a>
            ) : null}
            {canMessage ? (
              <button type="button" className={css.outlineButton} onClick={onMessage}>
                <MessageIcon />
                <FormattedMessage id="CoachProfile.message" values={{ name: firstName }} />
              </button>
            ) : null}
            {ownLink ? (
              <CopyLinkButton
                name={ownLink.name}
                params={ownLink.params}
                labelId="CoachProfile.copyYourLink"
                className={css.copyButton}
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProfileHero;
