import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

import { useIntl } from '../../util/reactIntl';

import css from './FilterSheet.module.css';

/**
 * A dialog over the page: a centred card on a computer, a sheet rising from the bottom on a phone
 * (the design's "More filters" and its phone version). Closes on Escape, on a tap on the dimmed
 * page and on the ×; keeps the page behind it from scrolling while open; moves focus into itself and
 * gives it back to whatever opened it.
 *
 * Rendered into the page's body, and only while open, so server-side rendering never shows it.
 *
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onClose
 * @param {React.ReactNode} props.title the heading's content
 * @param {string} props.label the dialog's accessible name
 * @param {React.ReactNode} props.children the scrolling part
 * @param {React.ReactNode} [props.footer] the pinned bottom row
 */
const FilterSheet = props => {
  const { isOpen, onClose, title, label, children, footer } = props;
  const intl = useIntl();
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return ReactDOM.createPortal(
    <div
      className={css.overlay}
      data-testid="filter-sheet-overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={label} className={css.dialog}>
        <div className={css.head}>
          <h2 className={css.title}>{title}</h2>
          <button
            type="button"
            ref={closeRef}
            className={css.close}
            aria-label={intl.formatMessage({ id: 'FindACoach.close' })}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className={css.content}>{children}</div>
        {footer ? <div className={css.footer}>{footer}</div> : null}
      </section>
    </div>,
    document.body
  );
};

export default FilterSheet;
