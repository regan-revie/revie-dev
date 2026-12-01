import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';

import { useConfiguration } from '../../../context/configurationContext';
import { useRouteConfiguration } from '../../../context/routeConfigurationContext';
import { useIntl } from '../../../util/reactIntl';
import { userDisplayNameAsString } from '../../../util/data';
import { profileRoute, coachSlugOf } from '../../../util/slugLinks';
import { manageDisableScrolling } from '../../../ducks/ui.duck';
import { Page, LayoutSingleColumn } from '../../../components';

import FooterContainer from '../../FooterContainer/FooterContainer';
import SessionTopbar from '../../ListingPage/SessionPage/SessionTopbar';
import SessionInquiryModal from '../../ListingPage/SessionPage/SessionInquiryModal';
import { handleContactUser, handleSubmitInquiry } from '../../ListingPage/ListingPage.shared';
import {
  sendInquiry,
  setInitialValues as setListingInitialValues,
} from '../../ListingPage/ListingPage.duck';
import { PRONOUNS_KEY } from '../../ListingPage/SessionPage/coachFields';
import { firstNameOf } from '../../ListingPage/SessionPage/sessionPageHelpers';

import { bookableSessions, firstSentence, pronounForms, reviewsOfCoach } from './profileHelpers';
import ProfileHero from './ProfileHero';
import ProfileSessions from './ProfileSessions';
import ProfileReviews from './ProfileReviews';
import ProfileStory from './ProfileStory';
import ProfileAsk from './ProfileAsk';

import css from './CoachProfile.module.css';

/**
 * A coach's profile page, redesigned (docs/design/coach-profile/): the maroon hero, her sessions,
 * what clients say, her story, and "Ask her first". Every part with nothing to show is left out: the
 * sessions section and the hero's "See sessions" button with no bookable session, the reviews with
 * none. Wherever the page speaks about her it uses her pronouns ("they" when none are set).
 *
 * @param {Object} props
 * @param {Object} props.user the coach (user entity; the current user's own entity on her own page)
 * @param {Array} props.listings her published sessions
 * @param {Array} props.reviews every public review about her (clients' and her own of clients)
 * @param {Object} props.currentUser
 * @param {boolean} props.isOwnProfile
 * @param {boolean} props.scrollingDisabled
 */
const CoachProfile = props => {
  const {
    user,
    listings = [],
    reviews: allReviews = [],
    currentUser,
    isOwnProfile,
    scrollingDisabled,
  } = props;
  const config = useConfiguration();
  const routes = useRouteConfiguration();
  const intl = useIntl();
  const history = useHistory();
  const location = useLocation();
  const dispatch = useDispatch();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const inquiryInProgress = useSelector(state => state.ListingPage?.sendInquiryInProgress);
  const inquiryError = useSelector(state => state.ListingPage?.sendInquiryError);

  // `userFields` can be given (the styleguide and tests); the page otherwise reads them from the configuration.
  const userFields = props.userFields || config.user?.userFields;
  const profile = user?.attributes?.profile || {};
  const displayName = userDisplayNameAsString(user, '');
  const firstName = profile.firstName || firstNameOf(displayName);
  const pronounsKey = (profile.publicData || {})[PRONOUNS_KEY];
  const pronoun = pronounForms(Array.isArray(pronounsKey) ? pronounsKey[0] : pronounsKey);

  const sessions = bookableSessions(listings);
  const reviews = reviewsOfCoach(allReviews);

  // A message needs a session to hang on (the marketplace's own inquiry is a transaction on a
  // listing): her first bookable session, else any published one. Without one there is nothing to
  // send it through, so the Message buttons and the "Ask her first" band are left out. Nor does she
  // message herself.
  const messageListing = sessions[0] || listings.find(l => l.attributes?.state === 'published');
  const canMessage = !isOwnProfile && !!messageListing;

  const onMessage = () =>
    handleContactUser({
      history,
      params: { id: messageListing.id.uuid },
      currentUser,
      callSetInitialValues: (setInitialValuesFn, values) => dispatch(setInitialValuesFn(values)),
      setInitialValues: setListingInitialValues,
      location,
      routes,
      setInquiryModalOpen: setInquiryOpen,
    })();

  const onSubmitInquiry = handleSubmitInquiry({
    history,
    params: { id: messageListing?.id?.uuid },
    getListing: () => messageListing,
    onSendInquiry: (listing, message) => dispatch(sendInquiry(listing, message)),
    routes,
    setInquiryModalOpen: setInquiryOpen,
  });

  // Her own readable address, for "Copy your link" (only once the server has made it).
  const ownLink = isOwnProfile && coachSlugOf(user) ? profileRoute(user) : null;

  const title = intl.formatMessage(
    { id: 'CoachProfile.schemaTitle' },
    { name: displayName, marketplaceName: config.marketplaceName }
  );
  const description = firstSentence(profile.bio) || undefined;

  return (
    <Page
      scrollingDisabled={scrollingDisabled}
      title={title}
      description={description}
      schema={{
        '@context': 'http://schema.org',
        '@type': 'ProfilePage',
        mainEntity: { '@type': 'Person', name: displayName },
        name: title,
      }}
    >
      <LayoutSingleColumn topbar={<SessionTopbar />} footer={<FooterContainer />}>
        <div className={css.page} data-testid="coach-profile">
          <ProfileHero
            user={user}
            firstName={firstName}
            displayName={displayName}
            reviews={reviews}
            userFields={userFields}
            hasSessions={sessions.length > 0}
            canMessage={canMessage}
            onMessage={onMessage}
            ownLink={ownLink}
          />
          <ProfileSessions sessions={sessions} firstName={firstName} />
          <ProfileReviews reviews={reviews} possessive={pronoun.possessive} />
          <ProfileStory
            user={user}
            firstName={firstName}
            userFields={userFields}
            pronoun={pronoun.select}
            afterReviews={reviews.length > 0}
          />
          {canMessage ? (
            <ProfileAsk
              firstName={firstName}
              pronoun={pronoun.select}
              object={pronoun.object}
              onMessage={onMessage}
            />
          ) : null}
        </div>
        {canMessage ? (
          <SessionInquiryModal
            title={messageListing.attributes.title}
            authorDisplayName={displayName}
            isOpen={!!currentUser && inquiryOpen}
            onClose={() => setInquiryOpen(false)}
            sendInquiryError={inquiryError}
            sendInquiryInProgress={inquiryInProgress}
            onSubmitInquiry={onSubmitInquiry}
            onManageDisableScrolling={(componentId, disable) =>
              dispatch(manageDisableScrolling(componentId, disable))
            }
          />
        ) : null}
      </LayoutSingleColumn>
    </Page>
  );
};

export default CoachProfile;
