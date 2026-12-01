import React from 'react';

import { FormattedMessage } from '../../../util/reactIntl';

import { MessageIcon } from './ProfileIcons';

import css from './CoachProfile.module.css';

/** The lavender band: "Not sure she's the one? Ask her first." with a Message button. */
const ProfileAsk = ({ firstName, pronoun, object, onMessage }) => (
  <section className={css.ask} aria-labelledby="coach-ask-heading" data-testid="profile-ask">
    <div className={css.askInner}>
      <div className={css.askText}>
        <h2 id="coach-ask-heading" className={css.headline}>
          <FormattedMessage
            id="CoachProfile.askHeading"
            values={{ pronoun, object, b: chunks => <b>{chunks}</b> }}
          />
        </h2>
        <p className={css.askBody}>
          <FormattedMessage id="CoachProfile.askBody" values={{ name: firstName }} />
        </p>
      </div>
      <button type="button" className={css.darkButton} onClick={onMessage}>
        <MessageIcon />
        <FormattedMessage id="CoachProfile.message" values={{ name: firstName }} />
      </button>
    </div>
  </section>
);

export default ProfileAsk;
