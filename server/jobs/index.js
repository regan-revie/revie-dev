/**
 * Background timers that run inside the web service. Deliberately plain setInterval rather than a
 * separate Render cron service: one deploy, one set of secrets, and the work is idempotent and
 * guarded by a Postgres claim, so a missed tick (a deploy, a restart) only delays recovery.
 *
 * Set DISABLE_BACKGROUND_JOBS=true to turn them off.
 *
 * Cadence is a cost decision. Sharetribe's usage-based pricing includes 1,000,000 API credits a month
 * and a listings or transactions query is 5 credits however small the answer, so a query every
 * minute is 216,000 credits a month and every two minutes 108,000. Only the loops that poll
 * Sharetribe are slowed; the ones that read our own database stay at a minute. docs/cutover-runbook.md
 * section 12 has the arithmetic. Change an interval here and update that section with it.
 */

const { runBookingSweep } = require('./bookingSweeper');
const { warmFindACoachDetails } = require('../api/findACoach/details');
const { createSharedListingsFetcher } = require('./publishedListings');
const { runReconcile } = require('../api/nylas/reconcile');
const { runGrantHealthCheck } = require('../api/nylas/grantHealth');
const { runTraitSync } = require('../api/coachTraits/reconcileTraits');
const { runPromoReconcile } = require('../api/promo/reconcile');
const { runSlugSync } = require('../api/slugs/reconcile');
const { resolveMissingEventIds } = require('../api/nylas/eventIdBackfill');
const { processDueEventCancellations } = require('../api/nylas/calendarEventSync');
const {
  processDueSessionEmails,
  backfillReminders,
  backfillConfirmations,
  reportOverdueConfirmations,
} = require('../api/nylas/sessionEmails');
const { reconcileBookingTimes } = require('../api/nylas/bookingTimeSync');
const log = require('../log');

// The base tick: our own database work (reminders, emails, calendar deletions) and the promo loop.
const SWEEP_EVERY_MS = 60 * 1000;
// The loops that query Sharetribe for the published listings: reconcile, coach traits, slugs. A new
// session becomes bookable and gets its readable link within about two minutes of publishing.
const LISTINGS_EVERY_MS = 2 * 60 * 1000;
// Keeps the Find a coach page's "next available" and review answers warm (server/api/findACoach/
// details.js), so no visitor waits for Nylas. The answers are remembered for 10 minutes, so this must
// be shorter than that. It reuses the listings query the three loops above already run, so it adds no
// Sharetribe credits of its own in steady state (a reviews read is 2 credits per coach per hour).
const FIND_A_COACH_WARM_EVERY_MS = 8 * 60 * 1000;
// The paid-but-unconfirmed bookings query runs on every Nth base tick. The sweeper already ignores
// bookings younger than two minutes, so a closed-tab payment is recovered about a minute later.
const BOOKING_QUERY_EVERY_N_TICKS = 2;
const FIRST_SWEEP_AFTER_MS = 30 * 1000;

const start = () => {
  if (process.env.DISABLE_BACKGROUND_JOBS === 'true') {
    console.log('[jobs] background jobs disabled'); // eslint-disable-line no-console
    return;
  }

  // One shared answer to "which listings are published, and who wrote them" (see publishedListings.js).
  const getListingsByCoach = createSharedListingsFetcher({ maxAgeMs: SWEEP_EVERY_MS });

  let running = false;
  let ticks = 0;
  const tick = async () => {
    // A slow sweep must not be overtaken by the next tick.
    if (running) return;
    running = true;
    const queryBookings = ticks % BOOKING_QUERY_EVERY_N_TICKS === 0;
    ticks += 1;
    try {
      if (queryBookings) {
        const result = await runBookingSweep();
        if (result.checked > 0) {
          console.log('[jobs] booking sweep', JSON.stringify(result)); // eslint-disable-line no-console
        }
      }
      // Calendar deletions whose five-minute wait is over (server/api/nylas/calendarEventSync.js).
      const deletions = await processDueEventCancellations();
      if (deletions.checked > 0) {
        console.log('[jobs] calendar deletions', JSON.stringify(deletions)); // eslint-disable-line no-console
      }
      // Session reminders and reschedule confirmations that are due (server/api/nylas/sessionEmails.js).
      const sessionEmails = await processDueSessionEmails();
      if (sessionEmails.checked > 0) {
        console.log('[jobs] session emails', JSON.stringify(sessionEmails)); // eslint-disable-line no-console
      }
      // Confirmed upcoming sessions that never got reminders queued.
      const reminders = await backfillReminders();
      if (reminders.queued > 0) {
        console.log('[jobs] reminders queued', JSON.stringify(reminders)); // eslint-disable-line no-console
      }
      // Sharetribe's booking follows a reschedule (release-6): catches a move whose update did not go
      // through when the notice arrived (server/api/nylas/bookingTimeSync.js).
      const bookingTimes = await reconcileBookingTimes();
      if (bookingTimes.updated > 0 || bookingTimes.failed > 0) {
        console.log('[jobs] booking times', JSON.stringify(bookingTimes)); // eslint-disable-line no-console
      }
      // Recent confirmed bookings whose "You're booked" email was never queued, and ones that were
      // queued but have not gone out (reported once each).
      const confirmations = await backfillConfirmations();
      if (confirmations.queued > 0) {
        console.log('[jobs] confirmations queued', JSON.stringify(confirmations)); // eslint-disable-line no-console
      }
      await reportOverdueConfirmations();
      // Bookings with no calendar event recorded yet, so the coach deleting one is recognised.
      const backfill = await resolveMissingEventIds();
      // Said when something changed; a booking that cannot be resolved is logged once, as it is given up on.
      if (backfill.resolved > 0 || backfill.gaveUp > 0) {
        console.log('[jobs] event id backfill', JSON.stringify(backfill)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'nylas-booking-sweep-failed', {});
    } finally {
      running = false;
    }
  };

  // The reconcile loop (server/api/nylas/reconcile.js): puts every coach's session listings on their
  // calendar, and keeps them there. Its own flag, so a slow booking sweep never delays it or the
  // other way round.
  let reconciling = false;
  const reconcileTick = async () => {
    if (reconciling) return;
    reconciling = true;
    try {
      const result = await runReconcile({ getListingsByCoach });
      const changed = Object.entries(result.statuses || {}).filter(
        ([status]) => !['unchanged', 'ineligible', 'reconnect-needed'].includes(status)
      );
      if (changed.length > 0) {
        console.log('[jobs] reconcile', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'nylas-reconcile-failed', {});
    } finally {
      reconciling = false;
    }
  };

  // Coach traits (language, location, ...) from the profile onto each published listing
  // (server/api/coachTraits/reconcileTraits.js). Its own flag and timer: it needs no calendar and no
  // database, so a Nylas problem must not stop it and it must not slow the reconcile loop.
  let syncingTraits = false;
  const traitsTick = async () => {
    if (syncingTraits) return;
    syncingTraits = true;
    try {
      const result = await runTraitSync({ getListingsByCoach });
      if (result.listingsUpdated > 0 || result.failed > 0) {
        console.log('[jobs] coach traits', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'coach-traits-loop-failed', {});
    } finally {
      syncingTraits = false;
    }
  };

  // Readable links: every coach with a published session gets /coach/{slug}, and her sessions
  // /coach/{slug}/{session}, kept right when a name or title changes (server/api/slugs/reconcile.js).
  // Its own flag and timer, like the traits pass, so no other job can hold it up.
  let syncingSlugs = false;
  const slugsTick = async () => {
    if (syncingSlugs) return;
    syncingSlugs = true;
    try {
      const result = await runSlugSync({ getListingsByCoach });
      if (result.changed > 0 || result.failed > 0) {
        console.log('[jobs] slugs', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'slug-sync-loop-failed', {});
    } finally {
      syncingSlugs = false;
    }
  };

  // Promo code uses follow their bookings: counted when paid, given back when the payment never
  // completed or the client was refunded in full (server/api/promo/reconcile.js). Its own flag.
  let reconcilingPromos = false;
  const promoTick = async () => {
    if (reconcilingPromos) return;
    reconcilingPromos = true;
    try {
      const result = await runPromoReconcile();
      if (result.paid > 0 || result.released > 0 || result.failed > 0) {
        console.log('[jobs] promo codes', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'promo-reconcile-loop-failed', {});
    } finally {
      reconcilingPromos = false;
    }
  };

  // The daily check of every coach's Google connection (server/api/nylas/grantHealth.js), in case a
  // Nylas grant.expired / grant.deleted notice never arrived. Own flag; runs a few minutes after
  // boot, then once a day (so also after each deploy, which costs one Nylas call per coach).
  const GRANT_CHECK_EVERY_MS = 24 * 60 * 60 * 1000;
  let lastGrantCheck = 0;
  let checkingGrants = false;
  const grantTick = async () => {
    if (checkingGrants || Date.now() - lastGrantCheck < GRANT_CHECK_EVERY_MS) return;
    checkingGrants = true;
    try {
      const result = await runGrantHealthCheck();
      if (!result.skipped) lastGrantCheck = Date.now();
      if (result.marked > 0 || result.failed > 0 || result.suspicious) {
        console.log('[jobs] grant check', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'nylas-grant-check-loop-failed', {});
    } finally {
      checkingGrants = false;
    }
  };

  // Find a coach: refresh the cached "next available" times and ratings before they expire. Own flag
  // and timer: a slow Nylas must not hold up anything else.
  let warmingFindACoach = false;
  const findACoachTick = async () => {
    if (warmingFindACoach) return;
    warmingFindACoach = true;
    try {
      const result = await warmFindACoachDetails({
        getListingsByCoach,
        everyMs: FIND_A_COACH_WARM_EVERY_MS,
      });
      if (result && !result.skipped) {
        console.log('[jobs] find a coach warm-up', JSON.stringify(result)); // eslint-disable-line no-console
      }
    } catch (e) {
      log.error(e, 'find-a-coach-warm-failed', {});
    } finally {
      warmingFindACoach = false;
    }
  };

  // unref(): these timers must never be the reason the process stays alive.
  setTimeout(tick, FIRST_SWEEP_AFTER_MS).unref();
  setInterval(tick, SWEEP_EVERY_MS).unref();
  setTimeout(reconcileTick, FIRST_SWEEP_AFTER_MS + 15 * 1000).unref();
  setInterval(reconcileTick, LISTINGS_EVERY_MS).unref();
  setTimeout(traitsTick, FIRST_SWEEP_AFTER_MS + 30 * 1000).unref();
  setInterval(traitsTick, LISTINGS_EVERY_MS).unref();
  setTimeout(slugsTick, FIRST_SWEEP_AFTER_MS + 40 * 1000).unref();
  setInterval(slugsTick, LISTINGS_EVERY_MS).unref();
  setTimeout(grantTick, 3 * 60 * 1000).unref();
  setInterval(grantTick, 60 * 60 * 1000).unref();
  setTimeout(findACoachTick, FIRST_SWEEP_AFTER_MS + 60 * 1000).unref();
  setInterval(findACoachTick, FIND_A_COACH_WARM_EVERY_MS).unref();
  setTimeout(promoTick, FIRST_SWEEP_AFTER_MS + 45 * 1000).unref();
  setInterval(promoTick, SWEEP_EVERY_MS).unref();
};

module.exports = { start };
