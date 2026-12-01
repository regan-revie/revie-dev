import React from 'react';

import { FormattedMessage } from '../../../util/reactIntl';
import { SessionCard } from '../../../components';

import css from './CoachProfile.module.css';

/**
 * "Book a session with {name}.": a card for each bookable session, alternating maroon and forest, in
 * a two-column grid (one column on a phone; an odd last card runs the full width). Nothing at all,
 * heading included, when she has no bookable session. `sessions` is already filtered
 * (profileHelpers.bookableSessions).
 */
const ProfileSessions = ({ sessions, firstName }) => {
  if (!sessions || sessions.length === 0) {
    return null;
  }
  return (
    <section
      id="sessions"
      className={css.sessions}
      aria-labelledby="coach-sessions-heading"
      data-testid="profile-sessions"
    >
      <div className={css.sectionInner}>
        <div className={css.sessionsHeader}>
          <h2 id="coach-sessions-heading" className={css.headline}>
            <FormattedMessage
              id="CoachProfile.sessionsHeading"
              values={{ name: firstName, b: chunks => <b>{chunks}</b> }}
            />
          </h2>
          <span className={css.sessionsNote}>
            <FormattedMessage id="CoachProfile.sessionsNote" />
          </span>
        </div>
        <div className={css.sessionGrid}>
          {sessions.map((listing, i) => (
            <SessionCard
              key={listing.id.uuid}
              listing={listing}
              tone={i % 2 === 0 ? 'maroon' : 'forest'}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProfileSessions;
