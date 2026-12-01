import { getBookingPageState } from './bookingState';

describe('getBookingPageState', () => {
  it.each([
    ['preauthorized', 'confirming'],
    ['declined', 'declined'],
    ['expired', 'declined'],
    ['payment-expired', 'declined'],
    ['accepted', 'live'],
    ['delivered', 'done'],
    ['reviewed', 'done'],
    ['reviewed-by-customer', 'done'],
  ])('%s is %s', (processState, kind) => {
    expect(getBookingPageState({ processState })).toEqual({ kind });
  });

  it('leaves what it has no design for (an inquiry, an unconfirmed payment) to the template page', () => {
    expect(getBookingPageState({ processState: 'inquiry' }).kind).toBeNull();
    expect(getBookingPageState({ processState: 'pending-payment' }).kind).toBeNull();
  });

  describe('cancelled: who cancelled, from what the server recorded', () => {
    const cancelState = (processState, metadata) =>
      getBookingPageState({ processState, metadata }).cancel;

    it('the client cancelled early: "client"', () => {
      expect(cancelState('canceled', { cancelledBy: 'client' })).toBe('client');
      // The note the cancel button leaves is enough if the record of who is not written yet.
      expect(cancelState('canceled', { cancelRequestedBy: 'customer' })).toBe('client');
    });

    it('the client cancelled inside 48 hours (their own state): "late"', () => {
      expect(cancelState('late-cancelled', { cancelledBy: 'client', lateCancelledAt: 'x' })).toBe(
        'late'
      );
      expect(cancelState('late-cancelled-completed', { cancelledBy: 'client' })).toBe('late');
    });

    it('the coach cancelled, here or by deleting the calendar event: "coach"', () => {
      // Both ways in are recorded the same: no client note, so the server writes `provider`.
      expect(cancelState('canceled', { cancelledBy: 'provider' })).toBe('coach');
    });

    it('a coach is never recorded as charging the client, even in a late-cancel state', () => {
      expect(cancelState('late-cancelled', { cancelledBy: 'provider' })).toBe('coach');
    });

    it('with nothing recording who (an operator cancel from Console): "operator", never a name', () => {
      expect(cancelState('canceled', {})).toBe('operator');
      expect(cancelState('canceled', undefined)).toBe('operator');
      expect(cancelState('canceled', { cancelRequestedBy: null })).toBe('operator');
    });

    it('a client cancelling is never reported as the coach cancelling', () => {
      expect(
        cancelState('canceled', { cancelledBy: 'client', cancelRequestedBy: 'customer' })
      ).toBe('client');
      expect(cancelState('canceled', { cancelRequestedBy: 'customer' })).not.toBe('coach');
    });

    it('right after cancelling here, the card knows before the transaction does', () => {
      const state = calendarView => getBookingPageState({ processState: 'accepted', calendarView });
      expect(state({ isCancelled: true, cancelFree: true }).cancel).toBe('client');
      expect(state({ isCancelled: true, cancelFree: false }).cancel).toBe('late');
      expect(state({ isCancelled: true, cancelFree: null }).cancel).toBe('unknown');
      expect(state({ isCancelled: false })).toEqual({ kind: 'live' });
    });
  });
});
