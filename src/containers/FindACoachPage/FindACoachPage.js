import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';

import { useConfiguration } from '../../context/configurationContext';
import { FormattedMessage, useIntl } from '../../util/reactIntl';
import { makeGetListingsByIdSelector } from '../../ducks/marketplaceData.duck';
import { isScrollingDisabled } from '../../ducks/ui.duck';
import { Page, LayoutSingleColumn } from '../../components';

import FooterContainer from '../FooterContainer/FooterContainer';
import SessionTopbar from '../ListingPage/SessionPage/SessionTopbar';
import SearchPageAccessWrapper from '../SearchPage/SearchPageAccessWrapper';

import ChooserBand from './ChooserBand';
import CoachCard from './CoachCard';
import MoreFilters from './MoreFilters';
import useCoachDetails from './useCoachDetails';
import {
  EXPERIENCE_KEYS,
  GOALS,
  experienceChipDisabled,
  featuredCoaches,
  filtersToSearch,
  groupByCoach,
  headlineKey,
  pickedGoals,
  isFirstVisit,
  matchCoaches,
  parseFilters,
  priceBounds,
  resolveResults,
  secondaryFilterCount,
} from './findACoachHelpers';

import css from './FindACoachPage.module.css';

const FEATURED_LIMIT = 4;

const optionsOf = (listingFields, key) =>
  (listingFields || []).find(f => f.key === key)?.enumOptions || [];

const asChoices = options => options.map(o => ({ key: `${o.option}`, label: o.label }));

const FilterIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M4 7h16M7 12h10M10 17h4" />
  </svg>
);

const InfoIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.5" />
  </svg>
);

/**
 * Find a coach, from the sessions and what the server knows about them. No Redux and no router in
 * here (the connected page below passes them in), so the examples and tests can render it directly.
 *
 * @param {Object} props
 * @param {Array} props.listings published session listings with their `author` attached
 * @param {Object} props.filters what the address says (see parseFilters)
 * @param {Function} props.onFilters `filters => void`
 * @param {Object|null} props.details `{nextAvailable, ratings}` from the server, null while loading
 * @param {Object} props.config the marketplace configuration (field labels, categories)
 * @param {number} [props.nowMs]
 */
export const FindACoachView = props => {
  const { listings, filters, onFilters, details, config, nowMs = Date.now() } = props;
  const intl = useIntl();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const listingFields = config?.listing?.listingFields;
  const userFields = config?.user?.userFields;
  const categories = config?.categoryConfiguration?.categories || [];
  const nextAvailable = details ? details.nextAvailable : null;

  const coaches = useMemo(() => groupByCoach(listings), [listings]);
  const identityOptions = optionsOf(listingFields, 'identity');
  const labelFor = useCallback(
    key => identityOptions.find(o => `${o.option}` === key)?.label || '',
    [identityOptions]
  );
  const bounds = useMemo(() => priceBounds(coaches), [coaches]);

  const experienceChips = EXPERIENCE_KEYS.map(key => ({
    key,
    label: labelFor(key),
    disabled: experienceChipDisabled(key, coaches, filters, { nextAvailable, nowMs }),
  })).filter(chip => chip.label);

  const firstVisit = isFirstVisit(filters);
  let results = [];
  let notice = false;
  let others = [];
  let featuredHasDates = true;
  if (firstVisit) {
    const featured = featuredCoaches(coaches, nextAvailable, nowMs, FEATURED_LIMIT);
    results = featured.results;
    if (!featured.pending && results.length === 0) {
      // Nobody is known to be free this week (or the dates could not be loaded): still show a few
      // coaches, without saying "available this week".
      featuredHasDates = false;
      results = matchCoaches(coaches, filters, { nextAvailable, nowMs }).slice(0, FEATURED_LIMIT);
    }
  } else {
    ({ results, notice, others } = resolveResults(coaches, filters, { nextAvailable, nowMs }));
  }

  const headline = headlineKey(filters);
  const picked = pickedGoals(filters);
  const goal = picked.length === 1 ? GOALS.find(g => g.id === picked[0]) : null;
  const bold = chunks => <b>{chunks}</b>;
  const headlineText = () => {
    const values = { count: results.length, b: bold };
    if (headline.kind === 'featured') {
      return (
        <FormattedMessage
          id={
            featuredHasDates ? 'FindACoach.headline.featured' : 'FindACoach.headline.featuredNoDate'
          }
          values={values}
        />
      );
    }
    if (headline.kind === 'goal') {
      return (
        <FormattedMessage
          id="FindACoach.headline.goal"
          values={{
            ...values,
            phrase: intl.formatMessage({ id: `FindACoach.phrase.${headline.goalKey}` }),
          }}
        />
      );
    }
    return (
      <FormattedMessage
        id={
          headline.kind === 'experience'
            ? 'FindACoach.headline.experience'
            : 'FindACoach.headline.any'
        }
        values={values}
      />
    );
  };

  const countFor = draft => resolveResults(coaches, draft, { nextAvailable, nowMs }).results.length;
  const activeFilters = secondaryFilterCount(filters);
  // The order of the cards depends on when each coach is next free, which the server answers a moment
  // after the page opens. Showing the cards first and moving them when the answer arrives makes them
  // jump, so the list waits for that answer (it comes back empty, not missing, if the call fails, and
  // then the cards show in listing order). Nothing to wait for when there are no coaches at all.
  const waitingForDates = details === null && coaches.length > 0;

  const renderCard = (entry, index) => (
    <CoachCard
      key={entry.coach.id}
      entry={entry}
      index={index}
      labelFor={labelFor}
      userFields={userFields}
      categories={categories}
      nextAvailable={nextAvailable || undefined}
      ratings={details?.ratings?.[entry.coach.id]}
    />
  );

  return (
    <div className={css.page} data-testid="find-a-coach">
      <ChooserBand
        filters={filters}
        onChange={partial => onFilters({ ...filters, ...partial })}
        experienceChips={experienceChips}
      />

      <div className={css.main}>
        {notice ? (
          <div role="status" className={css.notice} data-testid="no-experience-notice">
            <InfoIcon />
            <span>
              <FormattedMessage
                id={goal ? 'FindACoach.noExperience' : 'FindACoach.noExperienceAny'}
                values={{
                  b: bold,
                  noun: goal ? intl.formatMessage({ id: `FindACoach.noun.${goal.key}` }) : '',
                }}
              />
            </span>
          </div>
        ) : null}

        <div className={css.headRow}>
          <h2 className={css.headline} data-testid="results-headline">
            {headlineText()}
          </h2>
          <b className={css.countShort} aria-hidden="true">
            <FormattedMessage
              id={firstVisit ? 'FindACoach.countFeatured' : 'FindACoach.count'}
              values={{ count: results.length }}
            />
          </b>
          <button
            type="button"
            className={css.moreFilters}
            aria-haspopup="dialog"
            onClick={() => setFiltersOpen(true)}
          >
            <FilterIcon />
            <FormattedMessage id="FindACoach.moreFilters" />
            {activeFilters > 0 ? <span className={css.filterCount}>{activeFilters}</span> : null}
          </button>
        </div>

        {waitingForDates ? (
          <p className={css.empty} role="status">
            <FormattedMessage id="FindACoach.loading" />
          </p>
        ) : null}

        <div className={css.cards} data-testid="coach-cards">
          {waitingForDates ? null : results.map((entry, index) => renderCard(entry, index))}
        </div>

        {!waitingForDates && results.length === 0 ? (
          <p className={css.empty} data-testid="no-coaches">
            <FormattedMessage id="FindACoach.noCoaches" />
          </p>
        ) : null}

        {firstVisit && results.length > 0 && !waitingForDates ? (
          <p className={css.pickHint}>
            <FormattedMessage id="FindACoach.pickHint" />
          </p>
        ) : null}

        {others.length > 0 && !waitingForDates ? (
          <section
            aria-labelledby="other-coaches-title"
            className={css.others}
            data-testid="other-coaches"
          >
            <h2 id="other-coaches-title" className={css.headline}>
              <FormattedMessage id="SearchResultsPanel.otherSessionsHeading" />
            </h2>
            <div className={css.cards}>
              {others.map((entry, index) => renderCard(entry, results.length + index))}
            </div>
          </section>
        ) : null}
      </div>

      <MoreFilters
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onApply={draft => {
          onFilters(draft);
          setFiltersOpen(false);
        }}
        countFor={countFor}
        options={{
          languages: asChoices(optionsOf(listingFields, 'language')),
          places: asChoices(optionsOf(listingFields, 'coachlocation')),
          styles: asChoices(optionsOf(listingFields, 'communication_style')),
        }}
        priceBounds={bounds}
      />
    </div>
  );
};

/**
 * Keeps the filters in the page's address so a link can be shared, without going through the router:
 * the router would scroll the page to the top and run the page's data loading again on every chip.
 * The address is written with the browser's own `replaceState`; a different address arriving through
 * the router (a link to /s?goal=career,wlb while already here) is read again.
 */
export const useFiltersInUrl = () => {
  const location = useLocation();
  const [filters, setFilters] = useState(() => parseFilters(location.search));
  const written = useRef(location.search);

  useEffect(() => {
    if (location.search !== written.current) {
      written.current = location.search;
      setFilters(parseFilters(location.search));
    }
  }, [location.search]);

  const update = useCallback(next => {
    setFilters(next);
    const search = filtersToSearch(next);
    written.current = search;
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${search}${window.location.hash}`
      );
    }
  }, []);

  return [filters, update];
};

const FindACoachPageComponent = props => {
  const { config, intl, sessionIds, scrollingDisabled, inProgress } = props;
  const getListings = useMemo(makeGetListingsByIdSelector, []);
  const [filters, setFilters] = useFiltersInUrl();

  const listings = useSelector(state => getListings(state, sessionIds));
  const withAuthors = useMemo(() => listings.filter(l => l.author), [listings]);

  // Everything the server is asked about is the findable sessions and their coaches, once.
  const coaches = useMemo(() => groupByCoach(withAuthors), [withAuthors]);
  const sessionIdList = useMemo(() => coaches.flatMap(c => c.sessions.map(s => s.id.uuid)), [
    coaches,
  ]);
  const coachIdList = useMemo(() => coaches.map(c => c.id), [coaches]);
  const details = useCoachDetails(sessionIdList, coachIdList);

  const title = intl.formatMessage(
    { id: 'FindACoach.pageTitle' },
    { marketplaceName: config.marketplaceName }
  );

  return (
    <Page
      scrollingDisabled={scrollingDisabled}
      title={title}
      schema={{ '@context': 'http://schema.org', '@type': 'WebPage', name: title }}
    >
      <LayoutSingleColumn topbar={<SessionTopbar />} footer={<FooterContainer />}>
        {inProgress && withAuthors.length === 0 ? (
          <p className={css.loadingPage}>
            <FormattedMessage id="FindACoach.loading" />
          </p>
        ) : (
          <FindACoachView
            listings={withAuthors}
            filters={filters}
            onFilters={setFilters}
            details={details}
            config={config}
          />
        )}
      </LayoutSingleColumn>
    </Page>
  );
};

/**
 * The /s route: access rules of the template's search page (private marketplace, pending approval),
 * then Find a coach.
 */
const FindACoachPage = () => {
  const config = useConfiguration();
  const intl = useIntl();
  const sessionIds = useSelector(s => s.FindACoachPage.sessionIds);
  const error = useSelector(s => s.FindACoachPage.error);
  const inProgress = useSelector(s => s.FindACoachPage.inProgress);
  const scrollingDisabled = useSelector(s => isScrollingDisabled(s));
  const currentUser = useSelector(s => s.user.currentUser);

  return (
    <SearchPageAccessWrapper
      PageComponent={FindACoachPageComponent}
      searchListingsError={error}
      currentUser={currentUser}
      sessionIds={sessionIds}
      inProgress={inProgress}
      scrollingDisabled={scrollingDisabled}
      intl={intl}
    />
  );
};

export default FindACoachPage;
