import React from 'react';

import { FormattedMessage, useIntl } from '../../util/reactIntl';
import NamedLink from '../NamedLink/NamedLink';
import ExternalLink from '../ExternalLink/ExternalLink';

import logoCream from '../../assets/revie-logo-desktop-cream.png';

import css from './ReviFooter.module.css';

// The marketing site, and the two social accounts as heyrevie.com's own footer links them.
const SITE = 'https://heyrevie.com';
export const FOOTER_LINKS = {
  about: `${SITE}/about`,
  blog: `${SITE}/blog`,
  coaches: `${SITE}/coaches`,
};
export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/heyrevie_coaching',
  linkedin: 'https://www.linkedin.com/company/heyreviecoaching',
};
export const CONTACT_EMAIL = 'hello@heyrevie.com';

// Filled logos (the profile page's outline icons are too fine at footer size).
const InstagramIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path
      fillRule="evenodd"
      d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"
    />
  </svg>
);

const LinkedInIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11.25H3V9.75ZM9.5 9.75h3.8v1.54h.05c.53-1 1.82-2.04 3.75-2.04 4 0 4.75 2.63 4.75 6.05V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.69V21h-4V9.75Z" />
  </svg>
);

/**
 * The footer every page has except checkout (which keeps its own one-line footer): maroon, the logo,
 * the main links in capitals, a line for questions, the two social icons, then Terms, Privacy and the
 * copyright. Stacks on a phone. It replaces the template's hosted-asset footer
 * (containers/FooterContainer renders this).
 */
const ReviFooter = () => {
  const intl = useIntl();
  const year = new Date().getFullYear();

  return (
    <footer className={css.root} data-testid="revie-footer">
      <div className={css.inner}>
        <div className={css.top}>
          <NamedLink
            name="SearchPage"
            className={css.logoLink}
            ariaLabel={intl.formatMessage({ id: 'ReviFooter.home' })}
          >
            <img src={logoCream} alt="Revie" className={css.logo} />
          </NamedLink>

          <nav className={css.links} aria-label={intl.formatMessage({ id: 'ReviFooter.navLabel' })}>
            <NamedLink name="SearchPage" className={css.link}>
              <FormattedMessage id="ReviFooter.findACoach" />
            </NamedLink>
            <ExternalLink href={FOOTER_LINKS.about} target="_self" className={css.link}>
              <FormattedMessage id="ReviFooter.about" />
            </ExternalLink>
            <ExternalLink href={FOOTER_LINKS.blog} target="_self" className={css.link}>
              <FormattedMessage id="ReviFooter.blog" />
            </ExternalLink>
            <ExternalLink href={FOOTER_LINKS.coaches} target="_self" className={css.link}>
              <FormattedMessage id="ReviFooter.forCoaches" />
            </ExternalLink>
          </nav>
        </div>

        <div className={css.middle}>
          <p className={css.questions}>
            <FormattedMessage id="ReviFooter.questions" />{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={css.email}>
              {CONTACT_EMAIL}
            </a>
          </p>
          <div className={css.socials}>
            <ExternalLink
              href={SOCIAL_LINKS.instagram}
              className={css.social}
              aria-label={intl.formatMessage({ id: 'ReviFooter.instagram' })}
            >
              <InstagramIcon />
            </ExternalLink>
            <ExternalLink
              href={SOCIAL_LINKS.linkedin}
              className={css.social}
              aria-label={intl.formatMessage({ id: 'ReviFooter.linkedin' })}
            >
              <LinkedInIcon />
            </ExternalLink>
          </div>
        </div>

        <div className={css.bottom}>
          <NamedLink name="TermsOfServicePage" className={css.legalLink}>
            <FormattedMessage id="ReviFooter.terms" />
          </NamedLink>
          <NamedLink name="PrivacyPolicyPage" className={css.legalLink}>
            <FormattedMessage id="ReviFooter.privacy" />
          </NamedLink>
          <span className={css.copyright}>
            <FormattedMessage id="ReviFooter.copyright" values={{ year }} />
          </span>
        </div>
      </div>
    </footer>
  );
};

export default ReviFooter;
