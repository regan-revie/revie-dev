import React from 'react';

import { PANEL_STATES } from './RevieBookingPanel';
import { coach, panelProps as props, Stubbed, StubbedSoon } from './RevieBookingPanel.fixture';

/**
 * Styleguide examples for the session's booking side (docs/design/session-page/ Main, PhoneSheet,
 * States). Fixture times and a made-up coach, so every state can be looked at without an account.
 * The panel is a card from 1024px up and a bar plus a sheet below it: resize the window to see
 * both, or open "Phone sheet" at phone width.
 */

const Narrow = ({ children }) => (
  <div style={{ maxWidth: 400, margin: '24px auto' }}>{children}</div>
);

const Panel = () => (
  <Narrow>
    <Stubbed {...props(PANEL_STATES.FORM)} />
  </Narrow>
);
const PanelSoon = () => (
  <Narrow>
    <StubbedSoon {...props(PANEL_STATES.FORM)} />
  </Narrow>
);
const PhoneSheet = () => <Stubbed {...props(PANEL_STATES.FORM, { isOrderOpen: true })} />;
const ClientCannotBook = () => (
  <Narrow>
    <Stubbed {...props(PANEL_STATES.NOT_TAKING)} />
  </Narrow>
);
const ClientCannotBookTheyThem = () => (
  <Narrow>
    <Stubbed {...props(PANEL_STATES.NOT_TAKING, { author: coach('they-them') })} />
  </Narrow>
);
const CoachSetup = () => (
  <Narrow>
    <Stubbed
      {...props(PANEL_STATES.SETUP, {
        isOwnListing: true,
        setupCardProps: {
          calendarConnected: true,
          payoutDetailsSet: false,
          profileFinished: undefined,
        },
      })}
    />
  </Narrow>
);
const CoachSetupAll = () => (
  <Narrow>
    <Stubbed
      {...props(PANEL_STATES.SETUP, {
        isOwnListing: true,
        setupCardProps: {
          calendarConnected: false,
          payoutDetailsSet: false,
          profileFinished: false,
        },
      })}
    />
  </Narrow>
);
const CoachReconnect = () => (
  <Narrow>
    <Stubbed
      {...props(PANEL_STATES.SETUP, {
        isOwnListing: true,
        setupCardProps: {
          calendarConnected: false,
          calendarReconnectNeeded: true,
          payoutDetailsSet: true,
          profileFinished: undefined,
        },
      })}
    />
  </Narrow>
);

export const BookingPanelAndPhoneBar = { component: Panel, props: {}, group: 'booking' };
// Times from tomorrow: pick one less than 48 hours away to see its fine print.
export const BookingPanelTimesSoon = { component: PanelSoon, props: {}, group: 'booking' };
export const BookingPhoneSheet = { component: PhoneSheet, props: {}, group: 'booking' };
export const CannotBookClient = { component: ClientCannotBook, props: {}, group: 'booking' };
export const CannotBookClientTheyThem = {
  component: ClientCannotBookTheyThem,
  props: {},
  group: 'booking',
};
export const CannotBookCoachOneStep = { component: CoachSetup, props: {}, group: 'booking' };
export const CannotBookCoachThreeSteps = { component: CoachSetupAll, props: {}, group: 'booking' };
export const CannotBookCoachReconnect = { component: CoachReconnect, props: {}, group: 'booking' };
