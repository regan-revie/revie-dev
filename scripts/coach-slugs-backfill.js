/**
 * Give every coach who already has a published session her readable address (/coach/maya-r and
 * /coach/maya-r/her-session, built from her public display name), and copy it onto her profile and sessions. Run on the Render Shell (it
 * has the database and the Integration API credentials), or locally through
 * `op run --env-file=.env --`.
 *
 *   node scripts/coach-slugs-backfill.js --dry-run   work out every slug, report it, write nothing
 *   node scripts/coach-slugs-backfill.js --apply     write them
 *
 * One of the two is required; there is no default, so it can never write by accident. Safe to run
 * again: a coach and session already done are skipped. A coach whose slug differs from what her display
 * name gives gets the new slug as current (row shows previousCoachSlug) and the old one keeps redirecting. The report shows user and listing ids and the
 * slugs, no emails or secrets. Whichever environment the credentials belong to is the one this changes.
 */

const integration = require('../server/api/nylas/integration');
const store = require('../server/api/slugs/store');
const { runSlugBackfill } = require('../server/api/slugs/backfill');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const apply = args.includes('--apply');

const fail = message => {
  console.error(message); // eslint-disable-line no-console
  process.exit(1);
};

if (dryRun === apply) {
  fail('Usage: node scripts/coach-slugs-backfill.js <--dry-run|--apply>');
}

const sdk = integration.getIntegrationSdk();
if (!sdk) {
  fail('Integration API credentials are not set (SHARETRIBE_INTEGRATION_CLIENT_ID/_SECRET).');
}
if (!store.isAvailable()) {
  fail('DATABASE_URL is not set, so slugs cannot be stored.');
}

store
  .initSchema()
  .then(() => runSlugBackfill({ sdk, store, dryRun }))
  .then(({ rows, totals }) => {
    console.log(`slugs ${dryRun ? 'DRY RUN (nothing written)' : 'APPLIED'}`); // eslint-disable-line no-console
    rows.forEach(row => console.log(JSON.stringify(row))); // eslint-disable-line no-console
    console.log(JSON.stringify(totals)); // eslint-disable-line no-console
    process.exit(totals.errors > 0 ? 1 : 0);
  })
  .catch(e => fail(`Backfill failed: ${e.message}`));
