import React from 'react';

import { userDisplayNameAsString } from '../../util/data';
import Avatar from '../Avatar/Avatar';
import CoachPhoto from '../CoachPhoto/CoachPhoto';

/**
 * A person's photo as Revie's own sticker (CoachPhoto), with their initials when they have none, in
 * place of the template's grey round avatar: in the inbox, on reviews and in the profile form's
 * preview. A banned or deleted user keeps the template's avatar (its "banned" icon), since there is
 * no person to show.
 *
 * @param {Object} props
 * @param {Object} props.user user or currentUser entity (with `profileImage` when included)
 * @param {number} [props.width] the sticker's width in px (its height follows)
 * @param {string} [props.className]
 * @param {string} [props.sizes] the `sizes` attribute for the image
 * @param {string} [props.tone] the capsule behind: 'chartreuse' (default) or 'periwinkle'
 */
const PersonPhoto = props => {
  const { user, width = 44, className, sizes, tone } = props;
  const attributes = user?.attributes || {};
  if (attributes.banned || attributes.deleted) {
    return <Avatar className={className} user={user} disableProfileLink />;
  }
  const name = userDisplayNameAsString(user, '');
  return (
    <div className={className} style={{ width, flex: 'none' }}>
      <CoachPhoto
        image={user?.profileImage}
        name={name}
        sizes={sizes || `${width * 2}px`}
        tone={tone}
      />
    </div>
  );
};

export default PersonPhoto;
