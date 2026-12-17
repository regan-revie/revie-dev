import React, { useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../util/reactIntl';
import { GOALS, GOAL_ANY, pickedGoals, toggleGoal, toggled } from './findACoachHelpers';
import FilterSheet from './FilterSheet';

import css from './ChooserBand.module.css';

const Tick = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12l5 5 9-10" />
  </svg>
);

const Down = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/**
 * The goal chips, any number (a tap toggles, like the experience chips): "Not sure yet" first, then
 * the client's words for each category. "Not sure yet" clears the others and is never on with one.
 */
const GoalChips = ({ goals, onToggle, className }) => {
  const intl = useIntl();
  const options = [{ id: GOAL_ANY, key: 'any' }, ...GOALS];
  return (
    <div
      role="group"
      aria-label={intl.formatMessage({ id: 'FindACoach.goalGroupLabel' })}
      className={className}
    >
      {options.map(option => {
        const on = goals.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            className={classNames(css.goalChip, { [css.chipOn]: on })}
            onClick={() => onToggle(option.id)}
          >
            <FormattedMessage id={`FindACoach.goal.${option.key}`} />
          </button>
        );
      })}
    </div>
  );
};

/** The lived-experience chips, any number. A chip that would give nobody is greyed and cannot be tapped. */
const ExperienceChips = ({ chips, selected, onToggle, className }) => {
  const intl = useIntl();
  return (
    <div
      role="group"
      aria-label={intl.formatMessage({ id: 'FindACoach.experienceGroupLabel' })}
      className={className}
    >
      {chips.map(chip => {
        const on = selected.includes(chip.key);
        return (
          <button
            key={chip.key}
            type="button"
            disabled={chip.disabled}
            aria-disabled={chip.disabled || undefined}
            aria-pressed={chip.disabled ? undefined : on}
            className={classNames(css.experienceChip, {
              [css.chipOn]: on,
              [css.chipDisabled]: chip.disabled,
            })}
            onClick={() => onToggle(chip.key)}
          >
            {on ? <Tick /> : null}
            {chip.label}
          </button>
        );
      })}
    </div>
  );
};

/**
 * The maroon band: "Choose how you grow." and its two questions. Either works alone and nothing is
 * chosen to begin with. On a computer both are rows of chips; on a phone each is one chartreuse
 * button under its label, opening a sheet with the same chips (docs/design/find-a-coach/, CoachFirst
 * and CoachFirstPhone).
 *
 * @param {Object} props
 * @param {Object} props.filters
 * @param {Function} props.onChange `partial filters => void`
 * @param {Array<{key, label, disabled}>} props.experienceChips
 */
const ChooserBand = props => {
  const { filters, onChange, experienceChips } = props;
  const intl = useIntl();
  const [sheet, setSheet] = useState(null); // 'goal' | 'experience' | null

  // The phone's "Work on" button: the goal's name for one pick, "{N} goals" for more.
  const goalsPicked = pickedGoals(filters);
  let goalLabel = intl.formatMessage({ id: 'FindACoach.phoneGoalEmpty' });
  if (goalsPicked.length === 1) {
    goalLabel = intl.formatMessage({
      id: `FindACoach.goal.${GOALS.find(g => g.id === goalsPicked[0])?.key}`,
    });
  } else if (goalsPicked.length > 1) {
    goalLabel = intl.formatMessage(
      { id: 'FindACoach.phoneGoalCount' },
      { count: goalsPicked.length }
    );
  } else if (filters.goals.includes(GOAL_ANY)) {
    goalLabel = intl.formatMessage({ id: 'FindACoach.goal.any' });
  }
  const pickedLabels = experienceChips
    .filter(c => filters.experience.includes(c.key))
    .map(c => c.label);
  const experienceLabel =
    pickedLabels.length > 0
      ? pickedLabels.join(', ')
      : intl.formatMessage({ id: 'FindACoach.phoneExperienceEmpty' });

  const toggleGoalChip = id => onChange({ goals: toggleGoal(filters.goals, id) });
  const toggleExperience = key => onChange({ experience: toggled(filters.experience, key) });

  return (
    <section className={css.band} data-testid="find-a-coach-band">
      <div className={css.inner}>
        <h1 className={css.title}>
          <FormattedMessage id="FindACoach.title" values={{ b: chunks => <b>{chunks}</b> }} />
        </h1>

        {/* Computer: the two questions with their chips. */}
        <div className={css.wide} data-testid="band-chips">
          <div className={css.question}>
            <h2 className={css.questionTitle}>
              <span aria-hidden="true" className={css.number}>
                1
              </span>
              <span>
                <FormattedMessage
                  id="FindACoach.goalQuestion"
                  values={{ b: chunks => <b>{chunks}</b> }}
                />{' '}
                <span className={css.hint}>
                  <FormattedMessage id="FindACoach.goalHint" />
                </span>
              </span>
            </h2>
            <GoalChips goals={filters.goals} onToggle={toggleGoalChip} className={css.goalChips} />
          </div>
          <div className={css.question}>
            <h2 className={css.questionTitle}>
              <span aria-hidden="true" className={css.number}>
                2
              </span>
              <span>
                <FormattedMessage
                  id="FindACoach.experienceQuestion"
                  values={{ b: chunks => <b>{chunks}</b> }}
                />{' '}
                <span className={css.hint}>
                  <FormattedMessage id="FindACoach.experienceHint" />
                </span>
              </span>
            </h2>
            <ExperienceChips
              chips={experienceChips}
              selected={filters.experience}
              onToggle={toggleExperience}
              className={css.experienceChips}
            />
          </div>
        </div>

        {/* Phone: one labelled button per question. */}
        <div className={css.narrow} data-testid="band-buttons">
          <div className={css.field}>
            <span className={css.fieldLabel}>
              <FormattedMessage id="FindACoach.phoneGoalLabel" />
            </span>
            <button
              type="button"
              className={css.fieldButton}
              aria-haspopup="dialog"
              onClick={() => setSheet('goal')}
            >
              <span className={css.fieldValue}>{goalLabel}</span>
              <Down />
            </button>
          </div>
          <div className={css.field}>
            <span className={css.fieldLabel}>
              <FormattedMessage id="FindACoach.phoneExperienceLabel" />
            </span>
            <button
              type="button"
              className={css.fieldButton}
              aria-haspopup="dialog"
              onClick={() => setSheet('experience')}
            >
              <span className={css.fieldValue}>{experienceLabel}</span>
              <Down />
            </button>
          </div>
        </div>
      </div>

      <FilterSheet
        isOpen={sheet === 'goal'}
        onClose={() => setSheet(null)}
        label={intl.formatMessage({ id: 'FindACoach.phoneGoalLabel' })}
        title={
          <FormattedMessage
            id="FindACoach.goalQuestion"
            values={{ b: chunks => <b>{chunks}</b> }}
          />
        }
        footer={
          <>
            <button
              type="button"
              className={css.sheetClear}
              onClick={() => onChange({ goals: [] })}
            >
              <FormattedMessage id="FindACoach.filters.clearAll" />
            </button>
            <button type="button" className={css.sheetDone} onClick={() => setSheet(null)}>
              <FormattedMessage id="FindACoach.done" />
            </button>
          </>
        }
      >
        <div className={css.sheetBody}>
          <GoalChips goals={filters.goals} onToggle={toggleGoalChip} className={css.sheetChips} />
        </div>
      </FilterSheet>
      <FilterSheet
        isOpen={sheet === 'experience'}
        onClose={() => setSheet(null)}
        label={intl.formatMessage({ id: 'FindACoach.phoneExperienceLabel' })}
        title={
          <FormattedMessage
            id="FindACoach.experienceQuestion"
            values={{ b: chunks => <b>{chunks}</b> }}
          />
        }
        footer={
          <>
            <button
              type="button"
              className={css.sheetClear}
              onClick={() => onChange({ experience: [] })}
            >
              <FormattedMessage id="FindACoach.filters.clearAll" />
            </button>
            <button type="button" className={css.sheetDone} onClick={() => setSheet(null)}>
              <FormattedMessage id="FindACoach.done" />
            </button>
          </>
        }
      >
        <div className={css.sheetBody}>
          <ExperienceChips
            chips={experienceChips}
            selected={filters.experience}
            onToggle={toggleExperience}
            className={css.sheetChips}
          />
        </div>
      </FilterSheet>
    </section>
  );
};

export default ChooserBand;
