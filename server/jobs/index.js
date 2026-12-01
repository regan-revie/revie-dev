/**
 * Background timers that run inside the web service. Deliberately plain setInterval rather than a
 * separate Render cron service: one deploy, one set of secrets, and the work is idempotent and
 * guarded by a Postgres claim, so a missed tick (a deploy, a restart) only delays recovery.
 *
 * Set DISABLE_BACKGROUND_JOBS=true to turn them off.
 */

const { runBookingSweep } = require('./bookingSweeper');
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

const SWEEP_EVERY_MS = 60 * 1000;
const FIRST_SWEEP_AFTER_MS = 30 * 1000;

const start = () => {
  if (process.env.DISABLE_BACKGROUND_JOBS === 'true') {
    console.log('[jobs] background jobs disabled'); // eslint-disable-line no-console
    return;
  }

  let running = false;
  const tick = async () => {
    // A slow sweep must not be overtaken by the next tick.
    if (running) return;
    running = true;
    try {
      const result = await runBookingSweep();
      if (result.checked > 0) {
        console.log('[jobs] booking sweep', JSON.stringify(result)); // eslint-disable-line no-console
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
      const result = await runReconcile();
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
      const result = await runTraitSync();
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
      const result = await runSlugSync();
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

  // unref(): these timers must never be the reason the process stays alive.
  setTimeout(tick, FIRST_SWEEP_AFTER_MS).unref();
  setInterval(tick, SWEEP_EVERY_MS).unref();
  setTimeout(reconcileTick, FIRST_SWEEP_AFTER_MS + 15 * 1000).unref();
  setInterval(reconcileTick, SWEEP_EVERY_MS).unref();
  setTimeout(traitsTick, FIRST_SWEEP_AFTER_MS + 30 * 1000).unref();
  setInterval(traitsTick, SWEEP_EVERY_MS).unref();
  setTimeout(slugsTick, FIRST_SWEEP_AFTER_MS + 40 * 1000).unref();
  setInterval(slugsTick, SWEEP_EVERY_MS).unref();
  setTimeout(grantTick, 3 * 60 * 1000).unref();
  setInterval(grantTick, 60 * 60 * 1000).unref();
  setTimeout(promoTick, FIRST_SWEEP_AFTER_MS + 45 * 1000).unref();
  setInterval(promoTick, SWEEP_EVERY_MS).unref();
};

module.exports = { start };
