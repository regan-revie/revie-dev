import React, { useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../../util/reactIntl';
import {
  CERTIFICATIONS_KEY,
  COACH_QUOTE_KEY,
  COMMUNICATION_STYLE_KEY,
  LANGUAGES_KEY,
  LOCATION_KEY,
  SOCIAL_LINK_KEY,
  TOOLS_KEY,
} from '../../ListingPage/SessionPage/coachFields';
import {
  hasText,
  optionLabels,
  safeExternalUrl,
  socialKind,
  splitAfterLastComma,
} from '../../ListingPage/SessionPage/sessionPageHelpers';

import { splitBio } from './profileHelpers';
import { ChevronDown, InstagramIcon, LinkedInIcon, LinkIcon } from './ProfileIcons';

import css from './CoachProfile.module.css';

const SOCIAL_ICONS = { linkedin: LinkedInIcon, instagram: InstagramIcon, link: LinkIcon };

const Fact = ({ label, value }) =>
  hasText(value) ? (
    <div className={css.fact}>
      <span className={css.factLabel}>{label}</span>
      <span className={css.factValue}>{value}</span>
    </div>
  ) : null;

/**
 * "{Name}'s story.": her quote in an orange card, her bio (the first two paragraphs, the rest behind
 * "Read {name}'s story"), a round button to her social link; and beside it how she coaches, the
 * tools she uses and quick facts. Every part is left out while she has not filled it in. `afterReviews`
 * says the reviews band sits just above, which already separates the sections (no hairline).
 */
const ProfileStory = ({ user, firstName, userFields, pronoun, afterReviews }) => {
  const intl = useIntl();
  const [open, setOpen] = useState(false);

  const profile = user?.attributes?.profile || {};
  const publicData = profile.publicData || {};

  const quote = hasText(publicData[COACH_QUOTE_KEY]) ? publicData[COACH_QUOTE_KEY].trim() : null;
  const quoteParts = quote ? splitAfterLastComma(quote) : null;
  const { shown, rest } = splitBio(profile.bio);
  const socialHref = safeExternalUrl(publicData[SOCIAL_LINK_KEY]);
  const SocialIcon = socialHref ? SOCIAL_ICONS[socialKind(socialHref)] : null;
  const socialLabelId =
    socialHref && socialKind(socialHref) !== 'link'
      ? `CoachProfile.socialOn.${socialKind(socialHref)}`
      : 'CoachProfile.socialLink';

  const styles = optionLabels(
    userFields,
    COMMUNICATION_STYLE_KEY,
    publicData[COMMUNICATION_STYLE_KEY]
  );
  const tools = optionLabels(userFields, TOOLS_KEY, publicData[TOOLS_KEY]);
  const basedIn = optionLabels(userFields, LOCATION_KEY, publicData[LOCATION_KEY])[0];
  const speaks = optionLabels(userFields, LANGUAGES_KEY, publicData[LANGUAGES_KEY]).join(', ');
  const credentials = optionLabels(
    userFields,
    CERTIFICATIONS_KEY,
    publicData[CERTIFICATIONS_KEY]
  ).join(' · ');

  return (
    <section
      className={css.story}
      aria-labelledby="coach-story-heading"
      data-testid="profile-story"
    >
      <div className={css.storyGrid}>
        <div className={css.storyMain}>
          {afterReviews ? null : <div aria-hidden="true" className={css.hairline} />}
          <h2 id="coach-story-heading" className={css.headline}>
            <FormattedMessage
              id="CoachProfile.storyHeading"
              values={{ name: firstName, b: chunks => <b>{chunks}</b> }}
            />
          </h2>

          {quoteParts ? (
            <figure className={css.quoteCard} data-testid="profile-quote">
              <blockquote className={css.quote}>
                “{quoteParts.lead}
                <b>{quoteParts.bold}</b>”
              </blockquote>
            </figure>
          ) : null}

          {shown.length > 0 ? (
            <div className={css.bio} data-testid="profile-bio">
              {shown.map((p, i) => (
                <p key={`s${i}`}>{p}</p>
              ))}
              {open ? rest.map((p, i) => <p key={`r${i}`}>{p}</p>) : null}
            </div>
          ) : null}

          {rest.length > 0 ? (
            <div>
              <button
                type="button"
                className={css.toggle}
                onClick={() => setOpen(!open)}
                aria-expanded={open}
              >
                {open ? (
                  <FormattedMessage id="CoachProfile.showLess" />
                ) : (
                  <FormattedMessage id="CoachProfile.readStory" values={{ name: firstName }} />
                )}
                <span className={classNames(css.chevron, { [css.chevronOpen]: open })}>
                  <ChevronDown />
                </span>
              </button>
            </div>
          ) : null}

          {socialHref ? (
            <div className={css.socials}>
              <a
                href={socialHref}
                target="_blank"
                rel="noopener noreferrer"
                className={css.socialButton}
                aria-label={intl.formatMessage({ id: socialLabelId }, { name: firstName })}
              >
                <SocialIcon />
              </a>
            </div>
          ) : null}
        </div>

        <div className={css.storyAside}>
          {styles.length > 0 ? (
            <div className={css.traitBlock}>
              <h3 className={css.traitHeading}>
                <FormattedMessage id="CoachProfile.howCoaches" values={{ pronoun }} />
              </h3>
              <ul className={css.pills}>
                {styles.map((s, i) => (
                  <li key={`${s}-${i}`} className={css.pillPink}>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {tools.length > 0 ? (
            <div className={css.traitBlock}>
              <h3 className={css.traitHeading}>
                <FormattedMessage id="CoachProfile.toolsUsed" values={{ pronoun }} />
              </h3>
              <ul className={css.pills}>
                {tools.map((t, i) => (
                  <li key={`${t}-${i}`} className={css.pillBlue}>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div data-testid="quick-facts">
            <h3 className={css.traitHeading}>
              <FormattedMessage id="CoachProfile.quickFacts" />
            </h3>
            <Fact label={intl.formatMessage({ id: 'CoachProfile.basedIn' })} value={basedIn} />
            <Fact label={intl.formatMessage({ id: 'CoachProfile.speaks' })} value={speaks} />
            <Fact
              label={intl.formatMessage({ id: 'CoachProfile.credentials' })}
              value={credentials}
            />
            <Fact
              label={intl.formatMessage({ id: 'CoachProfile.sessionsFact' })}
              value={intl.formatMessage({ id: 'CoachProfile.videoCall' })}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProfileStory;
