/**
 * Which version of the client's booking page a transaction is, from its process state and, for a
 * cancellation, what the transaction and the "Your session" card know. Pure, so each state is
 * testable without rendering the page.
 *
 *   confirming   paid, waiting for our server to put it on the coach's calendar ("Confirming your session")
 *   declined     the time was taken or the payment was not finished: not charged ("That one didn't go through")
 *   live         booked and still to come
 *   done         the session has been and gone (completed, reviewed)
 *   cancelled    with `cancel`, who cancelled and what happened to the money:
 *                'client'   the client cancelled early: refunded in full
 *                'late'     the client cancelled inside 48 hours: charged in full (`transition/late-cancel`)
 *                'coach'    the coach cancelled, by us or by deleting the calendar event: refunded in full
 *                'operator' cancelled with nothing recording who (from Console, say): refunded in full
 *                'unknown'  the client has just cancelled here, the outcome not known yet
 *   null         anything else (an inquiry, a payment not yet confirmed): the template's own page
 */

const CONFIRMING = ['preauthorized'];
const DECLINED = ['declined', 'expired', 'payment-expired'];
const LIVE = ['accepted'];
const DONE = ['delivered', 'reviewed', 'reviewed-by-customer', 'reviewed-by-provider'];
const LATE = ['late-cancelled', 'late-cancelled-completed'];

/**
 * @param {Object} params
 * @param {string} params.processState the state TransactionPage works out (`stateData.processState`)
 * @param {Object} [params.metadata] the transaction's metadata (`cancelledBy` and `cancelRequestedBy` are written by the server)
 * @param {Object} [params.calendarView] what the "Your session" card reports: `{isCancelled, cancelFree}`
 * @returns {{kind: string|null, cancel?: string}}
 */
export const getBookingPageState = ({ processState, metadata, calendarView }) => {
  if (CONFIRMING.includes(processState)) return { kind: 'confirming' };
  if (DECLINED.includes(processState)) return { kind: 'declined' };
  // The server writes who cancelled into the metadata when it runs the cancellation (bookingSync.js):
  // 'client' or 'provider'. Every cancellation transition is run by our server, so the transition's
  // own `by` is always "operator" and says nothing about who it was.
  const cancelledBy = metadata?.cancelledBy;
  if (LATE.includes(processState)) {
    // Only a client can be charged for cancelling. A coach cancelling always refunds in full.
    return { kind: 'cancelled', cancel: cancelledBy === 'provider' ? 'coach' : 'late' };
  }
  if (processState === 'canceled') {
    const cancel =
      cancelledBy === 'provider'
        ? 'coach'
        : cancelledBy === 'client' || metadata?.cancelRequestedBy === 'customer'
        ? 'client'
        : 'operator';
    return { kind: 'cancelled', cancel };
  }
  if (LIVE.includes(processState)) {
    // Cancelled from this page a moment ago: the transaction has not caught up yet, the card has.
    if (calendarView?.isCancelled) {
      const cancel =
        calendarView.cancelFree === true
          ? 'client'
          : calendarView.cancelFree === false
          ? 'late'
          : 'unknown';
      return { kind: 'cancelled', cancel };
    }
    return { kind: 'live' };
  }
  if (DONE.includes(processState)) return { kind: 'done' };
  return { kind: null };
};
