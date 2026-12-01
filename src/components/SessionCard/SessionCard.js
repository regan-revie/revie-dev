import React from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../util/reactIntl';
import { types as sdkTypes } from '../../util/sdkLoader';
import { formatMoney } from '../../util/currency';
import { sessionRoute } from '../../util/slugLinks';
import NamedLink from '../NamedLink/NamedLink';
import useNextAvailable from '../../containers/ListingPage/SessionPage/useNextAvailable';
import {
  formatShortDay,
  hasText,
  sessionLengths,
  splitAfterLastComma,
} from '../../containers/ListingPage/SessionPage/sessionPageHelpers';

import css from './SessionCard.module.css';

const { Money } = sdkTypes;

const Arrow = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * What the card prices a session at, in subunits, and whether it is "from": the cheapest of its
 * lengths when there are several at different prices, the one price otherwise. Null when the listing
 * has no price to show.
 */
export const cardPrice = listing => {
  const { price, publicData } = listing?.attributes || {};
  const variants = Array.isArray(publicData?.priceVariants) ? publicData.priceVariants : [];
  const amounts = variants
    .map(v => Number(v?.priceInSubunits))
    .filter(n => Number.isFinite(n) && n > 0);
  const currency = price?.currency;
  if (amounts.length > 0 && currency) {
    const lowest = Math.min(...amounts);
    return { amount: lowest, currency, isFrom: amounts.some(a => a !== lowest) };
  }
  return price ? { amount: price.amount, currency, isFrom: false } : null;
};

/**
 * A session as a card, on a coach's profile and (later) in "Find a coach": a coloured card with the
 * "SIGNATURE SESSION" label, a chip per length, the title (Bold after the last comma), what you leave
 * with, the price and the next free day, and a round arrow. The whole card is one link to the
 * session. Hover tilts it a little and turns the arrow pink.
 *
 * Values are the approved design's (docs/design/coach-profile/, Cards).
 *
 * @param {Object} props
 * @param {Object} props.listing the session (listing entity); its `publicData` carries the readable
 *   address (see src/util/slugLinks.js), the price variants and `outcome_1`
 * @param {'maroon'|'forest'} [props.tone] maroon with lavender, or forest with chartreuse
 * @param {number} [props.tilt] hover tilt in degrees (the design alternates -1.2 and 1)
 * @param {string} [props.className]
 */
const SessionCard = props => {
  const { listing, tone = 'maroon', tilt, className } = props;
  const intl = useIntl();
  const { title, publicData = {} } = listing.attributes;

  const { lead, bold } = splitAfterLastComma(title);
  const lengths = sessionLengths(publicData);
  const outcome = hasText(publicData.outcome_1) ? publicData.outcome_1.trim() : null;
  const price = cardPrice(listing);
  const priceText = price
    ? formatMoney(intl, new Money(price.amount, price.currency)).replace(/\.00$/, '')
    : null;

  const nextStart = useNextAvailable({
    listingId: listing.id?.uuid,
    priceVariantName: publicData.priceVariants?.[0]?.name,
    enabled: !!publicData.calendarBookingEnabled,
  });
  const nextDay = nextStart ? formatShortDay(nextStart, intl.locale) : null;

  const tiltValue = tilt === undefined ? (tone === 'maroon' ? -1.2 : 1) : tilt;
  const { name, params } = sessionRoute(listing);

  return (
    <NamedLink
      name={name}
      params={params}
      className={classNames(css.card, tone === 'forest' ? css.forest : css.maroon, className)}
      style={{ '--tilt': `${tiltValue}deg` }}
      ariaLabel={intl.formatMessage({ id: 'SessionCard.ariaLabel' }, { title })}
    >
      <span className={css.top}>
        <span className={css.label}>
          <FormattedMessage id="SessionCard.label" />
        </span>
        {lengths.length > 0 ? (
          <span className={css.chips} data-testid="session-card-lengths">
            {lengths.map(minutes => (
              <span key={minutes} className={css.chip}>
                <FormattedMessage id="SessionCard.minutes" values={{ minutes }} />
              </span>
            ))}
          </span>
        ) : null}
      </span>

      <h3 className={css.title}>
        {lead}
        <b>{bold}</b>
      </h3>

      {outcome ? (
        <span className={css.leave}>
          <span className={css.leaveLabel}>
            <FormattedMessage id="SessionCard.youLeaveWith" />
          </span>
          <span data-testid="session-card-outcome">{outcome}</span>
        </span>
      ) : null}

      <span className={css.bottom}>
        <span className={css.priceBlock}>
          {priceText ? (
            <span className={css.price} data-testid="session-card-price">
              {price.isFrom ? (
                <FormattedMessage id="SessionCard.from" values={{ price: priceText }} />
              ) : (
                priceText
              )}
            </span>
          ) : null}
          {nextDay ? (
            <span className={css.next} data-testid="session-card-next">
              <FormattedMessage
                id="SessionCard.next"
                values={{ day: nextDay, b: chunks => <b>{chunks}</b> }}
              />
            </span>
          ) : null}
        </span>
        <span aria-hidden="true" className={css.go}>
          <Arrow />
        </span>
      </span>
    </NamedLink>
  );
};

export default SessionCard;
