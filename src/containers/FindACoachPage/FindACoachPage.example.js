import React, { useEffect, useState } from 'react';

import { Page, LayoutSingleColumn } from '../../components';
import { withPhoto } from '../../components/CoachPhoto/CoachPhoto.fixture';
import FooterContainer from '../FooterContainer/FooterContainer';
import SessionTopbar from '../ListingPage/SessionPage/SessionTopbar';

import { FindACoachView } from './FindACoachPage';
import { buildFixture, fixtureConfig } from './FindACoachPage.fixture';
import { filtersToSearch, parseFilters } from './findACoachHelpers';

/**
 * Styleguide examples for Find a coach (docs/design/find-a-coach/), with made-up coaches, so each
 * state can be looked at without an account. Open one as
 * /styleguide/c/FindACoachPage/<Example>/raw?bare=1 for the page without the styleguide around it.
 * The filters can also be set in that address, as on the real page, e.g. `?bare=1&goal=career&with=adhd`.
 */

const useBareStyleguide = () =>
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get('bare')) return;
    const nav = document.querySelector('[class*="StyleguidePage_navBar"]');
    const main = document.querySelector('[class*="StyleguidePage_main"]');
    const root = document.querySelector('#styleguide');
    const heading = document.querySelector('[class*="contentHeading"]');
    if (nav) nav.style.display = 'none';
    if (heading) heading.style.display = 'none';
    if (main) main.style.cssText = 'width:100%;max-width:none;margin:0;padding:0;flex:1 1 100%';
    if (root) {
      root.style.display = 'block';
      root.style.padding = '0';
    }
  }, []);

const Example = ({ initial, details = true, photo = true }) => {
  useBareStyleguide();
  const fixture = buildFixture({ photo: photo ? withPhoto() : undefined });
  const fromAddress = parseFilters(typeof window === 'undefined' ? '' : window.location.search);
  const [filters, setFilters] = useState(
    filtersToSearch(fromAddress) ? fromAddress : parseFilters(initial)
  );
  return (
    <Page title="Find a coach" scrollingDisabled={false}>
      <LayoutSingleColumn topbar={<SessionTopbar />} footer={<FooterContainer />}>
        <FindACoachView
          listings={fixture.listings}
          filters={filters}
          onFilters={setFilters}
          details={details ? fixture.details : null}
          config={fixtureConfig}
        />
      </LayoutSingleColumn>
    </Page>
  );
};

const CareerWithAdhd = () => <Example initial="?goal=career&with=adhd" />;
const FirstVisit = () => <Example initial="" />;
const TwoGoals = () => <Example initial="?goal=career,confidence" />;
const NoMatch = () => <Example initial="?goal=career&with=perimenopause" />;
const FewResults = () => <Example initial="?goal=confidence" />;
const DatesStillLoading = () => <Example initial="?goal=career" details={false} />;

export const CareerGrowthWithADHD = { component: CareerWithAdhd, props: {}, group: 'find a coach' };
export const FirstVisitNothingPicked = { component: FirstVisit, props: {}, group: 'find a coach' };
export const TwoGoalsPicked = { component: TwoGoals, props: {}, group: 'find a coach' };
export const ExperienceHasNoMatch = { component: NoMatch, props: {}, group: 'find a coach' };
export const FewerThanThreeCoaches = { component: FewResults, props: {}, group: 'find a coach' };
export const DatesStillLoadingState = {
  component: DatesStillLoading,
  props: {},
  group: 'find a coach',
};
