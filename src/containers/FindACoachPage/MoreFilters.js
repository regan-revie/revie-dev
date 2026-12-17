import React, { useEffect, useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../util/reactIntl';
import { toggled } from './findACoachHelpers';
import FilterSheet from './FilterSheet';

import css from './MoreFilters.module.css';

const ChipGroup = ({ title, options, selected, onToggle }) =>
  options.length === 0 ? null : (
    <div className={css.section} role="group" aria-label={title}>
      <b>{title}</b>
      <div className={css.chips}>
        {options.map(option => (
          <button
            key={option.key}
            type="button"
            aria-pressed={selected.includes(option.key)}
            className={classNames(css.chip, { [css.chipOn]: selected.includes(option.key) })}
            onClick={() => onToggle(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );

/** The price range: two sliders on one track, and the two numbers they stand for. */
const PriceRange = ({ bounds, minPrice, maxPrice, onChange }) => {
  const intl = useIntl();
  const { min, max } = bounds;
  if (!(max > min)) return null;
  const low = minPrice ?? min;
  const high = maxPrice ?? max;
  const percent = value => ((value - min) / (max - min)) * 100;
  // A handle at its end means "no limit", so it is left out of the address.
  const set = (nextLow, nextHigh) =>
    onChange({
      minPrice: nextLow <= min ? null : nextLow,
      maxPrice: nextHigh >= max ? null : nextHigh,
    });

  return (
    <div
      className={css.section}
      role="group"
      aria-label={intl.formatMessage({ id: 'FindACoach.filters.price' })}
    >
      <b>
        <FormattedMessage id="FindACoach.filters.price" />
      </b>
      <div className={css.slider}>
        <span className={css.track} />
        <span
          className={css.fill}
          style={{ left: `${percent(low)}%`, right: `${100 - percent(high)}%` }}
        />
        <input
          type="range"
          className={css.thumb}
          min={min}
          max={max}
          step={1}
          value={low}
          aria-label={intl.formatMessage({ id: 'FindACoach.filters.min' })}
          onChange={e => set(Math.min(Number(e.target.value), high), high)}
        />
        <input
          type="range"
          className={css.thumb}
          min={min}
          max={max}
          step={1}
          value={high}
          aria-label={intl.formatMessage({ id: 'FindACoach.filters.max' })}
          onChange={e => set(low, Math.max(Number(e.target.value), low))}
        />
      </div>
      <div className={css.numbers}>
        <div className={css.number}>
          <span className={css.numberLabel}>
            <FormattedMessage id="FindACoach.filters.min" />
          </span>
          <div className={css.numberBox}>
            <span className={css.dollar}>$</span>
            <span data-testid="price-min">{low}</span>
          </div>
        </div>
        <span className={css.to}>
          <FormattedMessage id="FindACoach.filters.to" />
        </span>
        <div className={css.number}>
          <span className={css.numberLabel}>
            <FormattedMessage id="FindACoach.filters.max" />
          </span>
          <div className={css.numberBox}>
            <span className={css.dollar}>$</span>
            <span data-testid="price-max">{high}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * "More filters": available this week, language, where the coach is based, how she communicates and
 * the price per session (docs/design/find-a-coach/, MoreFilters and PhoneMoreFilters). The choices
 * are held in a draft until "Show N coaches", so the page behind does not jump while the client
 * decides; the button says how many coaches the draft gives.
 *
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onClose
 * @param {Object} props.filters the page's current filters
 * @param {Function} props.onApply `draft => void`
 * @param {Function} props.countFor `draft => number` coaches a draft would show
 * @param {Object} props.options `{languages, places, styles}` as `[{key, label}]`
 * @param {{min: number, max: number}} props.priceBounds
 */
const MoreFilters = props => {
  const { isOpen, onClose, filters, onApply, countFor, options, priceBounds } = props;
  const intl = useIntl();
  const [draft, setDraft] = useState(filters);

  // Each opening starts from what the page has.
  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = partial => setDraft(d => ({ ...d, ...partial }));
  const clear = () =>
    setDraft(d => ({
      ...d,
      availableThisWeek: false,
      languages: [],
      places: [],
      styles: [],
      minPrice: null,
      maxPrice: null,
    }));
  const count = countFor(draft);

  return (
    <FilterSheet
      isOpen={isOpen}
      onClose={onClose}
      label={intl.formatMessage({ id: 'FindACoach.filters.label' })}
      title={
        <FormattedMessage id="FindACoach.filters.title" values={{ b: chunks => <b>{chunks}</b> }} />
      }
      footer={
        <>
          <button type="button" className={css.clear} onClick={clear}>
            <FormattedMessage id="FindACoach.filters.clearAll" />
          </button>
          <button type="button" className={css.show} onClick={() => onApply(draft)}>
            <FormattedMessage id="FindACoach.filters.show" values={{ count }} />
          </button>
        </>
      }
    >
      <div className={css.switchRow}>
        <span className={css.switchText}>
          <b>
            <FormattedMessage id="FindACoach.filters.available" />
          </b>
          <span className={css.hint}>
            <FormattedMessage id="FindACoach.filters.availableHint" />
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={draft.availableThisWeek}
          aria-label={intl.formatMessage({ id: 'FindACoach.filters.available' })}
          className={classNames(css.switch, { [css.switchOn]: draft.availableThisWeek })}
          onClick={() => change({ availableThisWeek: !draft.availableThisWeek })}
        >
          <span aria-hidden="true" className={css.knob} />
        </button>
      </div>
      <ChipGroup
        title={intl.formatMessage({ id: 'FindACoach.filters.language' })}
        options={options.languages}
        selected={draft.languages}
        onToggle={key => change({ languages: toggled(draft.languages, key) })}
      />
      <ChipGroup
        title={intl.formatMessage({ id: 'FindACoach.filters.where' })}
        options={options.places}
        selected={draft.places}
        onToggle={key => change({ places: toggled(draft.places, key) })}
      />
      <ChipGroup
        title={intl.formatMessage({ id: 'FindACoach.filters.style' })}
        options={options.styles}
        selected={draft.styles}
        onToggle={key => change({ styles: toggled(draft.styles, key) })}
      />
      <PriceRange
        bounds={priceBounds}
        minPrice={draft.minPrice}
        maxPrice={draft.maxPrice}
        onChange={change}
      />
    </FilterSheet>
  );
};

export default MoreFilters;
