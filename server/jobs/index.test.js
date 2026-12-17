/**
 * The cadence of the background jobs, counted. Sharetribe bills API credits per request (a listings or
 * transactions query is 5), so how often these loops call it is a cost, written down in
 * docs/cutover-runbook.md section 12. This test fails if a change makes them chatty again.
 */

jest.mock('../log', () => ({ error: jest.fn() }));
jest.mock('./bookingSweeper', () => ({ runBookingSweep: jest.fn() }));
jest.mock('../api/findACoach/details', () => ({ warmFindACoachDetails: jest.fn() }));
jest.mock('../api/nylas/reconcile', () => ({ runReconcile: jest.fn() }));
jest.mock('../api/nylas/grantHealth', () => ({ runGrantHealthCheck: jest.fn() }));
jest.mock('../api/coachTraits/reconcileTraits', () => ({ runTraitSync: jest.fn() }));
jest.mock('../api/promo/reconcile', () => ({ runPromoReconcile: jest.fn() }));
jest.mock('../api/slugs/reconcile', () => ({ runSlugSync: jest.fn() }));
jest.mock('../api/nylas/eventIdBackfill', () => ({ resolveMissingEventIds: jest.fn() }));
jest.mock('../api/nylas/calendarEventSync', () => ({ processDueEventCancellations: jest.fn() }));
jest.mock('../api/nylas/sessionEmails', () => ({
  processDueSessionEmails: jest.fn(),
  backfillReminders: jest.fn(),
  backfillConfirmations: jest.fn(),
  reportOverdueConfirmations: jest.fn(),
}));
jest.mock('../api/nylas/bookingTimeSync', () => ({ reconcileBookingTimes: jest.fn() }));

const { runBookingSweep } = require('./bookingSweeper');
const { warmFindACoachDetails } = require('../api/findACoach/details');
const { runReconcile } = require('../api/nylas/reconcile');
const { runTraitSync } = require('../api/coachTraits/reconcileTraits');
const { runPromoReconcile } = require('../api/promo/reconcile');
const { runSlugSync } = require('../api/slugs/reconcile');
const { resolveMissingEventIds } = require('../api/nylas/eventIdBackfill');
const { processDueEventCancellations } = require('../api/nylas/calendarEventSync');
const sessionEmails = require('../api/nylas/sessionEmails');
const { reconcileBookingTimes } = require('../api/nylas/bookingTimeSync');
const { runGrantHealthCheck } = require('../api/nylas/grantHealth');
const jobs = require('./index');

const MINUTE = 60 * 1000;

describe('background jobs', () => {
  // One fake Sharetribe client. The three listing loops are fakes that ask the shared getter, as the
  // real ones do; the real getter and the real "published listings" query sit in between.
  const sdk = { listings: { query: jest.fn() } };
  const askForListings = async ({ getListingsByCoach } = {}) => {
    await getListingsByCoach(sdk);
    return {};
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    delete process.env.DISABLE_BACKGROUND_JOBS;
    sdk.listings.query.mockResolvedValue({
      data: { data: [], included: [], meta: { totalPages: 1 } },
    });
    runBookingSweep.mockResolvedValue({ checked: 0, outcomes: {} });
    runReconcile.mockImplementation(askForListings);
    runTraitSync.mockImplementation(askForListings);
    runSlugSync.mockImplementation(askForListings);
    runPromoReconcile.mockResolvedValue({});
    warmFindACoachDetails.mockResolvedValue({ sessions: 0 });
    runGrantHealthCheck.mockResolvedValue({ skipped: true });
    resolveMissingEventIds.mockResolvedValue({});
    processDueEventCancellations.mockResolvedValue({ checked: 0 });
    sessionEmails.processDueSessionEmails.mockResolvedValue({ checked: 0 });
    sessionEmails.backfillReminders.mockResolvedValue({ queued: 0 });
    sessionEmails.backfillConfirmations.mockResolvedValue({ queued: 0 });
    sessionEmails.reportOverdueConfirmations.mockResolvedValue(undefined);
    reconcileBookingTimes.mockResolvedValue({ updated: 0, failed: 0 });
  });

  afterEach(() => jest.useRealTimers());

  // Start the jobs, let the first runs happen, then count a clean ten minutes (the first runs come at
  // odd offsets after boot, which would make the count depend on where the window starts).
  const tenSteadyMinutes = async () => {
    jobs.start();
    await jest.advanceTimersByTimeAsync(5 * MINUTE);
    jest.clearAllMocks();
    await jest.advanceTimersByTimeAsync(10 * MINUTE);
  };

  it('asks Sharetribe for the published listings once every two minutes, for all three loops together', async () => {
    await tenSteadyMinutes();

    // Each of the three loops ran five times in ten minutes...
    expect(runReconcile).toHaveBeenCalledTimes(5);
    expect(runTraitSync).toHaveBeenCalledTimes(5);
    expect(runSlugSync).toHaveBeenCalledTimes(5);
    // ...and the listings were asked for five times, not fifteen (nor thirty, as at a minute each).
    expect(sdk.listings.query).toHaveBeenCalledTimes(5);
  });

  it('looks for paid, unconfirmed bookings every two minutes', async () => {
    await tenSteadyMinutes();
    expect(runBookingSweep).toHaveBeenCalledTimes(5);
  });

  it('keeps the loops that only read our own database, and the promo loop, at a minute', async () => {
    await tenSteadyMinutes();
    // The base tick (reminders, emails, calendar deletions) ran every minute
    expect(processDueEventCancellations).toHaveBeenCalledTimes(10);
    expect(sessionEmails.processDueSessionEmails).toHaveBeenCalledTimes(10);
    expect(runPromoReconcile.mock.calls.length).toBe(10);
  });

  it('warms the Find a coach answers every eight minutes, which is inside their ten-minute memory', async () => {
    await tenSteadyMinutes(); // 10 minutes after the first 5
    // eight minutes apart: once or twice in any ten-minute window, never less often than that
    expect(warmFindACoachDetails.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(warmFindACoachDetails.mock.calls.length).toBeLessThanOrEqual(2);
    const options = warmFindACoachDetails.mock.calls[0][0];
    expect(options.everyMs).toBe(8 * MINUTE);
    expect(typeof options.getListingsByCoach).toBe('function');

    jest.clearAllMocks();
    await jest.advanceTimersByTimeAsync(16 * MINUTE);
    expect(warmFindACoachDetails).toHaveBeenCalledTimes(2);
  });

  it("adds no Sharetribe listings query of its own: it is handed the loops' shared getter", async () => {
    // The real warm-up is mocked; this checks only that it is given the shared getter, which reuses
    // the answer the reconcile, traits and slugs loops already fetched.
    await tenSteadyMinutes();
    expect(sdk.listings.query).toHaveBeenCalledTimes(5);
  });

  it('a failing warm-up is logged and tried again next time', async () => {
    warmFindACoachDetails.mockRejectedValue(new Error('boom'));
    jobs.start();
    await jest.advanceTimersByTimeAsync(20 * MINUTE);
    expect(warmFindACoachDetails.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(require('../log').error).toHaveBeenCalledWith(
      expect.any(Error),
      'find-a-coach-warm-failed',
      {}
    );
  });

  it('does nothing at all when switched off', async () => {
    process.env.DISABLE_BACKGROUND_JOBS = 'true';
    jobs.start();
    await jest.advanceTimersByTimeAsync(10 * MINUTE);
    expect(warmFindACoachDetails).not.toHaveBeenCalled();
    expect(runBookingSweep).not.toHaveBeenCalled();
    expect(sdk.listings.query).not.toHaveBeenCalled();
  });
});
