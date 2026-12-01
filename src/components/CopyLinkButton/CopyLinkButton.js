import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage } from '../../util/reactIntl';
import { useRouteConfiguration } from '../../context/routeConfigurationContext';
import { pathByRouteName } from '../../util/routes';

import css from './CopyLinkButton.module.css';

const CopyIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" />
  </svg>
);

const CheckIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// Clipboard API where the browser allows it (secure page, user gesture); otherwise the old way.
const writeToClipboard = async text => {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(field);
  if (!ok) throw new Error('copy failed');
};

/**
 * "Copy your link": a button that puts the page's full address on the clipboard and says so for a
 * moment ("Link copied"). The address is the route's own (a coach's /coach/maya-r, a session's
 * /coach/maya-r/her-session), made absolute with this site's origin at click time, so it is right on
 * Dev and Live without any setting.
 *
 * @param {Object} props
 * @param {string} props.name route name, e.g. 'CoachProfilePage'
 * @param {Object} props.params route params
 * @param {string} props.labelId message id for the button's text
 * @param {string} [props.className]
 */
const CopyLinkButton = props => {
  const { name, params, labelId, className } = props;
  const routeConfiguration = useRouteConfiguration();
  const [state, setState] = useState('idle'); // idle | copied | failed
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    const url = `${window.location.origin}${pathByRouteName(name, routeConfiguration, params)}`;
    try {
      await writeToClipboard(url);
      setState('copied');
    } catch (e) {
      setState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2500);
  };

  return (
    <>
      <button type="button" className={classNames(css.button, className)} onClick={onClick}>
        {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
        <FormattedMessage id={state === 'copied' ? 'CopyLinkButton.copied' : labelId} />
      </button>
      <span className={css.status} role="status">
        {state === 'copied' ? <FormattedMessage id="CopyLinkButton.copied" /> : null}
        {state === 'failed' ? <FormattedMessage id="CopyLinkButton.failed" /> : null}
      </span>
    </>
  );
};

export default CopyLinkButton;
