# Cutover runbook: platform.heyrevie.com onto this code (Dec 14, 2026)

One ordered, dated checklist from Dec 1 to Dec 14 and the first week after. It does not replace `go-live-plan.md` (the phases and the Console change log) or `decisions.md`; it puts every step in date order with an owner, a place and a check. **No secrets in this file** (it syncs to Claude.ai): variable names and 1Password item names only.

*Written 2026-12-01 as a plan; nothing here has been run.* Dec 1 is a Tuesday, Dec 14 a Monday, the code freeze (Dec 19) a Saturday, the public launch (Jan 1) a Friday.

**How to read a step.** `[ ]` to tick. **Who:** *Regan* (a dashboard or her own terminal) or *Claude* (code or a read-only check in this repo). **Where** is the exact screen or command. **Check** is how you know it worked; do not tick without it. Menu names in Sharetribe Console, Render, Postmark and Nylas are from memory and may have moved; the keys, variable names and commands are exact.

**Assumptions to confirm:** (1) times on Dec 14 are UK time (GMT); (2) Live's `platform.heyrevie.com` is the Sharetribe-hosted frontend today; (3) Claude's shell can read only the `Revie Dev` vault, so anything that needs a Live secret is run by Regan (Render Shell, or her own terminal).

---

## 1. Before anything starts: four things the brief gets wrong or leaves open

1. **There is no Stripe webhook to register.** Nothing in `server/` handles Stripe events (`server/apiRouter.js` has only the Nylas webhook route). Sharetribe receives Stripe's events itself. The Stripe work is: the live publishable key on our service, the live secret key in Live Console, and two dashboard checks (step T19). Do not add a Stripe webhook endpoint pointing at us.
2. **Live only needs release-7, not releases 3 to 6.** A transaction keeps the process version it started on, and Live has no transactions on 2 to 6; `go-live-plan.md` says "earlier releases first *if Live lacks them*", which is a defensive note, not a need. Pushing 3 to 6 means checking out old `process.edn` files from git and getting a stale one wrong. Plan: push the current `ext/transaction-processes/default-booking` once, alias `release-7`. (Your brief said "with all prior releases"; this departs from it. Say if you want parity of version numbers with Dev and I will add the pushes.)
3. **Dev and production would share one Nylas application, and that is a trap.** The Nov 4 decision put Dev on the EU production app. A Nylas webhook destination receives events for *every* grant in the application, so every Dev test booking would be POSTed to production (and every Live booking to Dev). Production's handler would record the booking and try `transition/operator-accept` on a Dev transaction id, which Live Sharetribe does not have, so it would answer with an error (I read `server/api/nylas/bookingSync.js`, which only skips a booking with *no* transaction id, not a foreign one). Nylas then retries and, from memory of its documentation, disables a destination that keeps failing for a few days: that destination is the one that confirms real bookings and processes cancellations. See decision D3.
4. **Business impact you should decide on knowingly (D8).** On the new code a fixed-length session that has not been set up shows "This coach isn't taking bookings yet". Every existing Live session is in that state until its coach connects Google Calendar, sets hours and has payout details. Live takes bookings through Sharetribe's own availability today; those stop on Dec 14 for every coach who has not onboarded. Coaches cannot connect early (the connect screens exist only in this code, and `ensureBookable` rewrites a listing's availability plan, which would change what the hosted site offers).

---

## 2. Decisions needed (Regan), latest day to decide

| # | Decision | My recommendation | Decide by |
|---|---|---|---|
| D1 | Process pushes to Live: release-7 only, or 3 to 7 | Release-7 only (see 1.2) | Dec 4 |
| D2 | Live listing approval (`listings.requireApprovalToPublish`): on or off. Phase 3 of the go-live plan says on; CLAUDE.md records Live as "user approval to join instead", on purpose | Leave Live as it is (off), keep user approval at sign-up. Turning it on adds a manual step between a coach finishing a session and clients seeing it, and the automatic setup only touches *published* sessions | Dec 4 |
| D3 | Nylas apps: (A) Dev goes back to the free US Sandbox (`api.us.nylas.com`), production keeps the EU app; (B) a second paid EU app for Dev; (C) keep sharing, change the webhook to acknowledge-and-ignore a transaction id that does not exist in its own marketplace (a small code change) and never book on Dev after Dec 14 | A. Costs an hour (Dev `.env` and Render values, reconnect the test calendar, `scripts/dev-resync-listing.js sync`) and removes the problem. C leaves a latent hazard | Dec 7 |
| D4 | How Live coaches' "walk away with" text becomes `outcome_1` to `outcome_3`. Console does not let an operator edit a listing, so "by hand" has to mean either the coach (new editor, on their own time) or a script (below) | Regan writes the lines in a spreadsheet; Claude adds a dry-run/apply script, `scripts/live-outcomes-import.js`, in the same style as the other backfills. New code, so it needs its own PR by Dec 9 | Dec 4 |
| D5 | Live's `timezone` listing field (a workaround the new code does not use). If it is required in Live Console, new sessions will ask for it | Turn `required` off at cutover, leave the field in place, remove it after the Zapier zap is checked (T27) | Dec 11 |
| D6 | Cutover time of day (assumed 08:00 to 13:00 UK, support is awake after 09:00 UK) | As written in section 6 | Dec 9 |
| D7 | How production deploys: `render.prod.yaml` (a second Blueprint so a Dev sync cannot touch production), service `revie-live`, database `revie-live-db`, `autoDeploy: false`, deployed by picking a commit by hand | Yes | Dec 4 |
| D8 | Existing Live bookings pause until each coach onboards (1.4). Phase it, accept it, or delay the flip | Accept, but ask for numbers: how many bookings a week does Live take today, and how many coaches will connect on day one? Send the coach email (T26) twice, Dec 9 and Dec 14 | Dec 4 |
| D9 | `REACT_APP_CSP`: `report` (as Dev) or `block` at launch | `report` for the first week, read the reports, then flip | Dec 11 |

---

## 3. Things with a waiting time, and the latest day to start each

| Item | Why it waits | Start | Latest start | Done when |
|---|---|---|---|---|
| **Sharetribe support ticket** (domain, rollback, Extend) | Their reply time is unknown; assume two working days. Ask: how to detach `platform.heyrevie.com` from the hosted frontend and the downtime between detach and our DNS; how to re-attach for rollback; whether Extend must be active before Live accepts a process push and an Integration API app; where "Marketplace URL" is set | **Dec 1 (today)** | Dec 4 | Written answers pasted into the "Answers" box at the end |
| **Upgrade to Extend** ($299/month, from memory; Console billing) | Billing and plan change; I do not know whether it is instant | Dec 3 | **Dec 7** (leaves Dec 8 to 11 for pushes, the Integration app and rehearsal) | Console shows Extend; `flex-cli process list --marketplace revie1` works |
| **Postmark account approval and `heyrevie.com` DKIM / Return-Path** | A new Postmark account can send only to its own domain until they approve it; DNS verification takes up to a day | Dec 1 (check status) | Dec 8 | Postmark shows the domain verified and the account approved |
| **Google OAuth: brand and app verification** (the consent screen says "Revie") | Google's review takes weeks; changing redirect URIs on a verified app does not restart it, adding a scope would | Dec 1 (check status) | Already late if not "In production, verified" | Step T20 passes with a Gmail account that is not a listed test user |
| **DNS TTL** on `platform.heyrevie.com` | The flip is only as fast as the *old* TTL; if it is 24 hours the lowering must happen 24 hours before | Dec 8 | **Dec 11** (Dec 13 is a Sunday) | `dig +short platform.heyrevie.com` shows TTL 300 and Regan has waited the old TTL out |
| **Nylas plan limit** (Essentials: 10 connected accounts in the pricing notes) | Soft launch is 3 to 5 coaches, Jan 1 is not | Dec 7 | Dec 14 | Plan covers the coaches you expect by Jan 31, or the upgrade is made |
| **Stripe** | Instant if the live account has no open actions; a Connect settings change can take days | Dec 1 (look for banners) | Dec 7 | No "action required" in Dashboard, Connect enabled in live mode |
| **Render TLS certificate** | Issued only after DNS points at Render, minutes to an hour | Dec 14 | n/a (it is on the day) | Render shows the domain Verified and a certificate |
| **Zapier zap check** (Sharetribe to Webflow) | I have not seen the zap | Dec 7 | Dec 11 | T27 |

---

## 4. Checklist, Tue Dec 1 to Fri Dec 11

### Tue Dec 1 (today)
- [ ] **T1 · Open the Sharetribe support ticket** (section 3). **Who:** Regan. **Where:** Console, Support. **Check:** ticket reference noted.
- [ ] **T2 · Start the status checks:** Postmark (approved? domain verified?), Google Cloud (consent screen "In production", verification "Verified", authorised domain `heyrevie.com`), Stripe (live mode, no action-required banners, Connect on). **Who:** Regan. **Check:** three yes/no answers written in the "Answers" box; any "no" becomes the first thing fixed.
- [ ] **T3 · Merge this runbook** (small PR). **Who:** Regan. **Check:** `docs/cutover-runbook.md` on `main`.

### Wed Dec 2
- [ ] **T4 · Read-only dump and diff of Live's hosted config against Dev** (every asset: texts, branding, listing types, listing fields, user fields, search, transactions/commission, access control, maps). This is the safety net behind the Console list in section 8: that list comes from the logs and may be incomplete, and `onboarding-fields.md` says Live's options "were not checked". **Who:** Claude, after Regan gives me Live's client id (it is public: it is in the Live site's own page source; do not paste any secret). **Where:** Asset Delivery API, no login, nothing written. **Check:** `docs/cutover-live-diff.md` listing every difference; section 8 corrected against it. Do not use `flex-cli assets push` on Live at any point: a push replaces the whole asset set.
- [ ] **T5 · Privacy fix on Live now, not at cutover:** Console, Users, user fields, `support`, `work`, `client_wants`: turn "show on profile page" off (Live's hosted frontend shows them publicly today). **Who:** Regan. **Check:** open a Live client profile signed out; the three answers are gone.

### Thu Dec 3
- [ ] **T6 · Upgrade Live to Extend.** **Who:** Regan. **Where:** Console, billing / plan. **Check:** plan reads Extend; ask support in the ticket if anything needs switching on for custom code.
- [ ] **T7 · Create Live's Integration API application**, the separate Console application (Build, Applications, Integration API), like Dev's `sharetribe_dev_nylas`. **Who:** Regan. **Check:** client id and secret in 1Password, vault `Revie`, item `sharetribe_live_integration` (fields `client_id`, `client_secret`). It can act as operator on every Live transaction, so it goes only onto the production service.

### Fri Dec 4
- [ ] **T8 · Decisions D1, D2, D4, D7, D8 made** (section 2). **Who:** Regan, with the Sharetribe answers in hand. **Check:** table updated, one line each.
- [ ] **T9 · 1Password, vault `Revie`: create the production items** (names only; each value in `credential` unless stated): `sharetribe_live_sdk` (the existing `Sharetribe` item may already hold client id and secret: reuse it, do not duplicate), `sharetribe_live_integration` (T7), `nylas_live_api_key`, `nylas_live_client_id`, `nylas_live_webhook_secret` (filled at T14), `postmark_live_server_token`, `stripe_live_publishable_key`, `google_login_oauth_live` (only if a separate production SSO client is made, otherwise reuse `google_login_oauth` and add a redirect URI), `sentry_live_dsn`. **Who:** Regan. **Check:** every item exists; none of the values is in this repo, in `.env` or in a chat.

### Mon Dec 7
- [ ] **T10 · `render.prod.yaml`** (Claude, new PR): a second Blueprint with the web service `revie-live` and `revie-live-db`, both Frankfurt, `autoDeploy: false`, same build and start commands as `render.yaml`, the fixed values and the `sync: false` list in section 7, and no `POSTMARK_SENDING_ENABLED` or `DISABLE_BACKGROUND_JOBS` value in the file (`sync: false`, so a Blueprint sync can never flip them back; that already happened once on Dev on Nov 17). It also adds a "production" paragraph to `docs/tech-constraints.md` and the sentence "Dev is `render.yaml`, production is `render.prod.yaml`" to `CLAUDE.md`. **Check:** `yarn format-ci` and tests pass; the PR changes no existing line of `render.yaml`.
- [ ] **T11 · D3 done** (Dev back on the Sandbox, or the second app, or the code change). **Who:** Regan decides, Claude helps. **Check:** a test booking on Dev produces no log line on the production service.
- [ ] **T12 · Extend done by today at the latest** (T6).

### Tue Dec 8
- [ ] **T13 · Create the production services:** Render, New, Blueprint, point at the repo, "Blueprint file path" `render.prod.yaml`. Before the first deploy enter the `sync: false` values from section 7, with `REACT_APP_MARKETPLACE_ROOT_URL` = the service's own `https://revie-live.onrender.com` (the rehearsal address; it changes on Dec 14), `POSTMARK_SENDING_ENABLED=false` and **`DISABLE_BACKGROUND_JOBS=true`**. **Who:** Regan. **Check:** service live; `curl -sI https://revie-live.onrender.com/` is 200; the Postgres is Frankfurt with backups on (look at the plan's backup retention: the booking-to-transaction table cannot be rebuilt, Nylas does not return our metadata). Why jobs are off: the loops (coach traits every 60 s, slugs, promo, availability setup) start writing to **Live** listings and users the minute the service boots, before any dry run has been read.
- [ ] **T14 · Nylas webhook destination for production.** **Who:** Regan, in the production service's Render Shell (the API key is in its environment, so nothing is pasted anywhere). `POST $NYLAS_API_BASE_URL/v3/webhooks` with `trigger_types` `booking.created`, `booking.pending`, `booking.rescheduled`, `booking.cancelled`, `event.updated`, `event.deleted`, `grant.expired`, `grant.deleted` and `webhook_url` **`https://revie-live.onrender.com/api/nylas/webhooks`** (the Render hostname, not `platform.heyrevie.com`: it does not depend on DNS, so the flip and a rollback never touch it). The response holds `webhook_secret` once: copy it into 1Password (`nylas_live_webhook_secret`) and Render (`NYLAS_WEBHOOK_SECRET`) and redeploy. Then `node scripts/nylas-add-grant-triggers.js --dry-run` and without `--dry-run` (it only adds, so it is safe even though the call above already includes them). **Check:** `GET /v3/webhooks` shows this destination `active` with all eight triggers; a hand-signed bad request answers 401 (the Nov 2026 production proof in `CLAUDE.md`).
- [ ] **T15 · Postmark production server:** create the server, copy its token into `POSTMARK_SERVER_TOKEN`, then in the Shell `node scripts/postmark-create-templates.js --dry-run`, then without. It is create-only, so a fresh server gets all eight templates with the current wording (the "overwrite one template" notes in `go-live-plan.md` apply only to a server that already has old ones). If you hand-edited wording on Dev's Postmark server, say so now: use Postmark's own "push templates to another server" instead of the script. **Who:** Regan. **Check:** the Postmark template list shows `booking-confirmed-client`, `session-reminder-60h-client`, `session-reminder-client`, `session-reminder-coach`, `session-rescheduled-client`, `session-rescheduled-coach`, `calendar-reconnect-coach`, `calendar-invite-declined-client`. Sending stays off (`POSTMARK_SENDING_ENABLED=false`).
- [ ] **T16 · Sentry:** a separate project or at least a separate DSN for production. (`server/log.js` tags events with `REACT_APP_ENV`, which is `production` on Dev as well, so one DSN would mix them.) Alert rules by email to Regan for these tags: `nylas-booking-failed-declined`, `nylas-cancel-refused`, `nylas-orphan-booking-cancelled`, `postmark-confirmation-failed`, `postmark-confirmation-overdue`, `nylas-grant-expired`, `nylas-grant-check-suspicious`, `nylas-ensure-bookable-failed`. **Who:** Regan. **Check:** a test event from the Render Shell arrives and emails.
- [ ] **T17 · Lower DNS TTL** on `platform.heyrevie.com` to 300 seconds, at the DNS host. Write down the old TTL and the time. **Who:** Regan. **Check:** `dig +noall +answer platform.heyrevie.com`.

### Wed Dec 9
- [ ] **T18 · Push release-7 to Live** (after Extend, D1). **Who:** Regan, from her own terminal (flex-cli is logged in as her; Claude does not touch the key). Claude gives the exact command list; the push is a new version of `ext/transaction-processes/default-booking`, alias `release-7`. `npx flex-cli process list --process default-booking --marketplace revie1` first (read-only; note the version number); then `process push`, then `process create-alias --alias release-7 --version <n>`, with `--marketplace revie1`. The "template `booking-accepted-request` is unused" warning is expected. **Check:** `process list` shows `release-7`; Live's own transactions are unaffected (they stay on `release-1`); the current Live site still takes a test booking as before (only a new alias exists; nothing points at it yet).
- [ ] **T19 · Stripe:** (1) Dashboard, live mode, copy the publishable key into 1Password (`stripe_live_publishable_key`) and Render `REACT_APP_STRIPE_PUBLISHABLE_KEY`, and confirm it belongs to the same Stripe account as the secret key Live Console already holds (Console, Build, payments). A mismatch fails silently, as on Dev. (2) Dashboard, Radar rules: checkout no longer collects a billing address (the card field takes the postcode), so a rule that requires an address match would decline real cards. (3) Dashboard, Connect settings: the platform name and branding that coaches see on Express onboarding read "Revie". **Check:** the real-card booking at T23 is the proof.
- [ ] **T20 · Google, both clients:** add the redirect URIs (Google Cloud, Credentials). SSO client: `https://revie-live.onrender.com/api/auth/google/callback` now, `https://platform.heyrevie.com/api/auth/google/callback` on Dec 14. Nylas/calendar client: Nylas's EU callback is already there; the connect flow's own return address `…/api/nylas/callback` is registered in the Nylas dashboard, Application, Callback URIs: add the rehearsal address now, the real one on Dec 14. In Live Console create the **Google identity provider client** (the same client id as `REACT_APP_GOOGLE_CLIENT_ID`; the secret stays in the environment, not Console). **Who:** Regan. **Check:** the "Continue with Google" button works on the rehearsal address (T23). The calendar consent screen test: connect a Gmail account that is **not** a test user; the screen must say **Revie** (not Nylas), name the two calendar scopes and nothing about Gmail, and show no "unverified app" warning. Also confirm publishing status "In production" (a "Testing" app expires coaches' calendar access after 7 days).
- [ ] **T21 · Coach heads-up email #1** (first of two, see T26). **Who:** Regan (Klaviyo, marketing; not Postmark). **Check:** sent; replies go to hello@heyrevie.com.
- [ ] **T22 · First deploy, rehearsal address.** Deploy the commit to be cut over (a tagged commit on `main`, `autoDeploy` is off). **Who:** Regan, Render, Manual Deploy. **Check:** `https://revie-live.onrender.com/` renders; `curl -sD- http://…/api/auth/google -o /dev/null | grep -i location` shows a `client_id` that does **not** start `op%3A%2F%2F`; Render logs say the background jobs are disabled; Sentry has a "service started" event.

### Thu Dec 10: rehearsal on Live data (no DNS, jobs still off)
- [ ] **T23 · Rehearsal smoke test** on `revie-live.onrender.com` against Live: the six checks in section 9, with a **test coach and test client of your own** (a real Stripe Connect Express onboarding for the coach, in live mode; a real card, price as low as Stripe allows, then refunded). The test coach's session is public on the Live marketplace until you close it: name it plainly and close it in Console afterwards. **Who:** Regan, Claude watches Render logs and Sentry. **Check:** all of section 9 passes; the refund appears in Stripe.
  - Because jobs are off, the coach's session is not set up by the minute loop here; run it once by hand in the Render Shell instead: the Calendar page's own Save (`POST /api/nylas/sync-me`) does it for that coach.
  - Run `node scripts/promo-line-item-spike.js <listing-id> 15` here too (it asks for the test client's email and hidden password in the terminal), and keep the output: it proves Sharetribe accepts the promo line items on **Live** before a real code exists.
- [ ] **T24 · Fix anything T23 found.** Re-deploy. Re-run only the failed check.

### Fri Dec 11: data and Console, batch A (additive, invisible to the hosted site)
- [ ] **T25 · Console batch A on Live** (list in section 8): new fields and new options only. **Who:** Regan; Claude checks it afterwards with a fresh read-only dump (T4 again). **Check:** zero differences in the "batch A" rows of the diff.
- [ ] **T26 · Coach email #2** is written (sent on Dec 14 at T44): what changes, the three things each coach does (connect Google Calendar, set hours, add payout details), and that sessions already booked on the old site stay as they are.
- [ ] **T27 · Zapier:** open the zap (I have not seen it) and note which Sharetribe fields it reads; **pause it before the backfills** (every listing write would otherwise fire it); re-enable it on Dec 15 and test with one real edit. **Who:** Regan.
- [ ] **T28 · Backfills, dry runs first**, in the production service's Render Shell (jobs are still off), each dry run read by you before its apply: `node scripts/coach-traits-backfill.js reverse --dry-run` (listings to empty profile fields; it will list unmapped options: fix those in Console, never by editing option keys), then `reverse --apply`, then `forward --dry-run`, `forward --apply`. Then `node scripts/coach-slugs-backfill.js --dry-run` (read every slug and every `-2` clash) and `--apply`. **Check:** the second run of each says nothing to do.
- [ ] **T29 · Promo codes** (Render Shell). Same settings as the Dev test codes unless you change them: `node scripts/promo-codes.js create NEWYEAR15 --percent 15 --first-session-only --expires "2027-02-01 00:00" --tz America/Los_Angeles --max-uses 50 --per-customer 1` and `node scripts/promo-codes.js create WELCOME10 --percent 10 --first-session-only --per-customer 1`. 15% is the ceiling in code. **Check:** `node scripts/promo-codes.js list` shows both ACTIVE and NEWYEAR15 expiring `2027-02-01T08:00:00.000Z`.
- [ ] **T30 · Outcome text (D4)** and **session lengths audit.** Claude runs a read-only audit of every Live listing with price variants (the dump showed 47 variants over 46 listings: 60 min x24, 90 x16, 75 x4, 45 x2, 30 x1): every variant must have a name, a price and a `bookingLengthInMinutes`, because the server refuses a booking whose variant is missing or whose length does not match. **Check:** a table of any listing without a length (to fix in Console or by its coach) before Dec 14. The Nylas side makes one configuration per distinct length, so 45 and 75 are fine.

**Dec 12 to 13 (weekend): no deploys, no Console edits.** Sat Dec 12: read Dec 11's output once more, check the Sentry alerts fire. Sun Dec 13:
- [ ] **T31 · Inventory of open Live transactions** (Console, Orders): anything waiting for a coach to accept, and every accepted booking with a future date. They keep running on `release-1` after the flip (the coach's accept and decline buttons stay; payouts follow Sharetribe's own timers), but they are not on any Nylas calendar and get no Postmark reminder. Write the list; email those coaches and clients personally on Dec 14. **Who:** Regan.
- [ ] **T32 · Freeze check:** one commit chosen, tested (`yarn test-ci`, `yarn format-ci` green on it), the same commit already deployed to the rehearsal address. Take a **fresh read-only dump of Live's hosted config** (the "before" for rollback). **Who:** Claude (dump), Regan (decides the commit).

---

## 5. Monday Dec 14, hour by hour (UK time)

Open `docs/cutover-runbook.md`, the Render dashboard, Console (Live), the DNS host, Sentry and this repo's terminal in separate windows. **Point of no return: the first booking by someone outside the team.** Until then every step can be undone. Nobody outside the team is told to book before Jan 1.

| Time | Step | Who |
|---|---|---|
| **07:30** | **T33 · Pre-flight.** Render prod green; Sentry quiet; jobs still off; `POSTMARK_SENDING_ENABLED=false`; the freeze commit deployed; Stripe key matches (T19); fresh "before" dump saved; Sharetribe's answers to the ticket at hand (domain detach and re-attach, in writing). Stop here if any of it is missing. | Regan, Claude |
| **08:00** | **T34 · Set `REACT_APP_MARKETPLACE_ROOT_URL=https://platform.heyrevie.com`** on the service and let it rebuild (build-time variable: a restart is not enough). Add `https://platform.heyrevie.com/api/auth/google/callback` and `…/api/nylas/callback` to Google and Nylas (T20). **Check:** build done, `revie-live.onrender.com` still 200 (the webhook destination lives there). | Regan |
| **08:30** | **T35 · Add the custom domain in Render** (`platform.heyrevie.com`). Render shows the DNS record it wants and cannot issue a certificate yet. Note the target. | Regan |
| **09:00** | **T36 · Sharetribe frontend switch,** exactly as support told you: detach the domain from the hosted frontend. *From here the old site is unavailable until the DNS change lands. Do T37 immediately.* | Regan |
| **09:05** | **T37 · DNS:** the CNAME for `platform` to the Render target, TTL 300. **Check:** `dig +short platform.heyrevie.com`; Render shows the domain Verified and issues the certificate; `curl -sI https://platform.heyrevie.com/` is 200 with the new site's markup (view source: the `<title>` is the marketplace name). Rollback is still free. | Regan |
| **09:30** | **T38 · Live Console, "Marketplace URL"** (where support said) = `https://platform.heyrevie.com`, so emails link to the new site. | Regan |
| **09:40** | **T39 · Console batch B on Live** (section 8), **in this order and the logo last** (the cream wordmark on the old white topbar was invisible; on the new maroon topbar the maroon one is). Then `notificationPrimaryButton` `#310416`. **Check:** reload the site; topbar, sign-up form (client: account type, name, email, password, age check, terms), search and a coach page all look right. | Regan, Claude re-dumps and diffs |
| **10:30** | **T40 · Switch the system on.** Render, Environment: remove `DISABLE_BACKGROUND_JOBS`; set `POSTMARK_SENDING_ENABLED=true`; save (this redeploys). **Check, in the logs, within five minutes:** the coach-traits, slug and promo loops run and report "unchanged"/"nothing to do" (the backfills already did the work); no `nylas-ensure-bookable-failed`; no error from Postmark. A Sharetribe write you did not expect is a stop. | Regan, Claude reads logs |
| **10:45** | **T41 · Production smoke test on the real domain**, section 9, with a **real card and your own test coach and client**: booking, email, reschedule, cancel, refund, a promo code. A coach whose session is not yet set up must read "isn't taking bookings yet". **Do not tell anyone yet.** | Regan, Claude watches |
| **12:30** | **T42 · Decision gate.** All of section 9 green and no Sentry alert: go. Otherwise rollback (section 10) before anyone else books. | Regan |
| **12:45** | **T43 · Tidy:** remove the rehearsal redirect URIs from Google and Nylas once T41 is green. Check the old `/u/{id}` and `/l/{slug}/{id}` links from heyrevie.com (Webflow) redirect to `/coach/...`. | Regan |
| **13:00** | **T44 · Send coach email #2** (T26) and the personal notes from T31. Close the test session in Console. | Regan |

**Dec 15 to 18:** re-enable and test the Zapier zap (T27); Console batch B on **Test** too, so it mirrors Live again (not blocking; do not use Test's "Copy changes to Live" for any of this, see 6 below); push release-7 to Test (optional); read Sentry daily; watch the first coaches onboard; **Sat Dec 19 code freeze.** Soft launch to Dec 31 follows `go-live-plan.md`. Do not announce before Jan 1.

---

## 6. Things not to do

- **Do not use Console's "Copy changes to…" (Test to Live) for the cutover.** It would carry Test's access control (a private marketplace, listing approval on) onto a Live that is public with user approval on purpose, and Dev's cream wordmark before Live runs this code. Make the edits by hand from section 8.
- **Do not `flex-cli assets push` to Live.** It replaces the whole asset set.
- **Do not copy `BOOKING_PROCESS_ALIAS` from `render.yaml` before T18 has been done and checked.**
- **Do not leave the Dev webhook destination subscribed to anything it should not handle after Dec 14** unless D3 is C.

---

## 7. Production environment variables (names only)

Set in `render.prod.yaml` (not secret): `NODE_VERSION`, `NODE_ENV=production`, `REACT_APP_ENV=production`, `SERVER_SHARETRIBE_TRUST_PROXY=true`, `REACT_APP_SHARETRIBE_USING_SSL=true`, `REACT_APP_CSP` (D9), `REACT_APP_MARKETPLACE_NAME=Revie`, `NYLAS_API_BASE_URL=https://api.eu.nylas.com`, `BOOKING_PROCESS_ALIAS=default-booking/release-7`, `DATABASE_URL` (from `revie-live-db`).

Entered in the Render dashboard (`sync: false`). **B** = baked in at build time, so changing it needs a full redeploy:

| Variable | Comes from |
|---|---|
| `REACT_APP_MARKETPLACE_ROOT_URL` **(B)** | `https://revie-live.onrender.com` until Dec 14, then `https://platform.heyrevie.com`, no trailing slash |
| `REACT_APP_SHARETRIBE_SDK_CLIENT_ID` **(B)** | Live Sharetribe application client id (1Password `Revie`, `Sharetribe`) |
| `SHARETRIBE_SDK_CLIENT_SECRET` | same item, Live (never the `Revie Dev` one) |
| `SHARETRIBE_INTEGRATION_CLIENT_ID` / `SHARETRIBE_INTEGRATION_CLIENT_SECRET` | the Live Integration API application (T7) |
| `REACT_APP_STRIPE_PUBLISHABLE_KEY` **(B)** | Stripe, live mode (T19) |
| `NYLAS_API_KEY`, `NYLAS_CLIENT_ID` | the production (EU) Nylas application |
| `NYLAS_WEBHOOK_SECRET` | the secret of the production destination, shown once at T14 |
| `POSTMARK_SERVER_TOKEN` | the production Postmark server (T15) |
| `POSTMARK_SENDING_ENABLED` | `false` until T40, then `true` |
| `DISABLE_BACKGROUND_JOBS` | `true` from T13 until T40, then deleted |
| `REACT_APP_GOOGLE_CLIENT_ID` **(B)**, `GOOGLE_CLIENT_SECRET` | the Google SSO OAuth client (T20) |
| `REACT_APP_SENTRY_DSN` **(B)** | the production Sentry project (T16) |

Deliberately **not** set: `REACT_APP_MAPBOX_ACCESS_TOKEN` / `REACT_APP_GOOGLE_MAPS_API_KEY` (they come from the map asset in Console; confirm Live's map asset has a key in T4), `REACT_APP_GOOGLE_ANALYTICS_ID`, `REACT_APP_PLAUSIBLE_DOMAINS` (conversion tracking is the first thing cut if time is short, per `go-live-plan.md`; it is not on the Dec 14 path), `RSA_PRIVATE_KEY` / `KEY_ID` (Dev's Google SSO works without them), `BASIC_AUTH_*`, `SERVER_SHARETRIBE_CONSOLE_URL`.

---

## 8. Live Console changes (exact keys)

The complete list of Dev-only changes is `go-live-plan.md` ("Dev-only Console changes to apply to Test and Live at cutover"); this is that list sorted by when to do it. **T4's diff overrides it where they disagree.** Never rename or remove an option key.

**Batch A, Dec 11, additive** (a new field or option the hosted site simply does not show, or shows harmlessly):
- User fields (create): `communication_style` (public, multiple choice, coach only, not in sign-up, same six options as the listing field), `coach_title` (short text, public, coach only; leave `required` off, it is required in code), `clients_love` (long text, public, coach only; `required` off, required in code).
- Listing fields (create): `outcome_1` (required), `outcome_2`, `outcome_3` (type `shortText`, public, labels "Outcome 1/2/3", not search filters, not shown as details), `prep_link` (short text, public, not required, not a filter, not shown as a detail, label "Prep link (optional)").
- Options (add): user `location` `australia-nz` "Australia & New Zealand"; user `personality_identifier` `perimenopause` "Perimenopause / menopause", `disabled` "Disabled", `caregiver` "Caregiver", `adhd` "ADHD", `autistic` "Autistic"; user `certifications` `emcc` "EMCC accredited coach"; listing `coachlocation` `australia-nz`; listing `identity` `perimenopause`, `disabled`, `caregiver`, `adhd`, `autistic` (same keys as the user side).
- **Compare Live's current options and labels first** (T4): they were never checked, and a coach's stored value under a key Live does not have is reported as unmapped by the backfill, not guessed.

**Batch B, Dec 14 at T39, changes what the hosted site shows** (so done at the flip, not before):
1. *Access control:* nothing changes unless D2 says otherwise. Do not touch the public/private setting or user approval.
2. *Listing type `signature-session`:* `defaultListingFields.files` = false, `imageSettings.limitImages` = false, `messagingOptions.fileAttachments` = true. Check commission is the 20% provider commission with no customer commission (Dev's checkout says "No booking fees" only then).
3. *User fields, sign-up off* (`displayInSignUp` false): `previous_experience`, `support`, `intent`, `budget`, `other_details`, `identity` (gender; asked on the account page instead), `certifications`, `othercerts`. Keep `location` shown (the code hides it from clients).
4. *User fields, `required` off:* `previous_experience`, `support`, `intent`, `budget`, `location`. *Show on profile page off* for `support`, `work`, `client_wants` (done early at T5).
5. *User type `coach`:* display name off sign-up. *`certifications`:* `showConfig.unselectedOptions` as Dev.
6. *Listing fields, `required` off:* `identity`, `communication_style`, `language`, `coachlocation` (copied from the coach's profile by the server). `timezone`: `required` off (D5).
7. *Relabels:* user `personality_identifier` field label "Lived experience (clients can filter by this)"; options `first-generation` "First generation", `chronic-illness` "Chronic illness", `immigrant` "Expat / immigrant", `neurodivergent` "Neurodivergent"; listing `identity` `single-parent` "Single parent", `chronically-ill` "Chronic illness", `neurdivergent` (sic) "Neurodivergent" without a trailing space; listing `communication_style` Direct / Empathetic / Analytical / Supportive / Challenging / Intuitive; listing `structure` "Highly structured" / "Flexible / adaptive" / "Led by you".
8. *Marketplace texts:* replace the 1,397-key copy with the trimmed overrides (decision "Console texts hold only Revie's overrides"), including the instant-booking wording.
9. *Email texts:* the release-3 booking emails, the nine release-4 keys (`docs/email-texts-release-4-paste-into-dev.json`), the release-5 keys (optional, `docs/email-texts-release-5-paste-into-dev.json`) and the footer line. Console email texts shadow the templates' inline defaults.
10. *Branding:* `notificationPrimaryButton` `#310416`; then **last**, the `logo` (Dev's cream desktop wordmark) and `loginBackgroundImage`.
11. *Search:* remove the "Session Length" filter if Live has one (Live has no `length` field, so there is probably nothing to do; T4 confirms).
12. *Not to be done:* removing the `length` field (Live has none) and removing `timezone` (after T27).

---

## 9. Smoke tests (rehearsal on Dec 10, again on the real domain at T41)

Use your own test coach (Stripe Express onboarded, Google calendar connected, hours set) and test client, a real card, the lowest price Stripe allows, and a session more than 48 hours away.

1. **Book with a real card.** Pick a length, a time, pay. *Expect:* the order page goes from "Confirming" to "You're booked"; the event is on the coach's Google Calendar with a Meet link; the Postmark "You're booked" email arrives with the calendar file, in the client's timezone; `operator-accept` captured the payment (Console shows the transaction `accepted`); Stripe shows the charge captured.
2. **Promo code:** repeat with `WELCOME10`. *Expect:* "Promo discount (WELCOME10)" on checkout, the order page and the email; the coach's page shows the full price.
3. **Reschedule** (more than 48 hours out): confirm dialog, new time. *Expect:* event moved in Google, "Session moved" email, the order page and Sharetribe's booking show the new time (release-7 `update-booking`).
4. **Cancel** (more than 48 hours out). *Expect:* confirm step states the refund; event gone from the calendar; Sharetribe `canceled`; **Stripe shows the full refund**; cancellation emails to both.
5. **Coach deletes the event in Google Calendar** (a second booking): after five minutes, the client is refunded in full and told so.
6. **Late cancel** (a booking less than 48 hours out): charged, `late-cancelled`, no review prompts. Optional on Dec 10; costs a real charge, which pays out to the test coach.

Also: sign in with Google; a coach with no calendar sees the setup card and a client sees "isn't taking bookings yet"; `/u/{id}` redirects to `/coach/...`; a logged-out visitor to checkout is sent to sign in and returned.

---

## 10. Rollback

**A. A bad deploy** (code bug, the service is healthy): Render, the service, Deploys, **Rollback** on the previous good deploy. This changes code only: not environment variables (put back a changed variable by hand) and not the database, whose tables are created with "if not exists" and are additive. Bookings made meanwhile stay valid, because the booking table, Sharetribe and Nylas are untouched. Webhooks arrive at the Render hostname throughout.

**B. Abandoning the cutover** (before the first outside booking): DNS `platform` back to Sharetribe's target, re-attach the domain in Sharetribe as support described, Marketplace URL back, and Console batch B undone in reverse (logo first, so the old white topbar is not left with a cream logo). Test bookings are cancelled in Console. Free.

**C. Abandoning after real bookings exist.** Do B, plus:
- Every booking the new code made is on `release-7`, a custom process the hosted frontend does not know (it has no `late-cancelled` state and shows release-7 transactions wrongly). The hosted site cannot cancel or reschedule them. Honour them: the event is on the coach's calendar and the payment is captured. Cancellations and refunds are done by an operator in Console (the operator `cancel` transition refunds in full); list them from `nylas_bookings` in the production Postgres.
- **Close every session the new code switched on** (`calendarBookingEnabled: true`): it carries a 24/7 availability plan (`ensureBookable` writes one so Sharetribe's check passes), and on the hosted site that is a bookable session with no calendar check, which would double-book the coach. At soft-launch size that is 3 to 5 listings, by hand in Console.
- Leave the production service and the Nylas webhook running so refunds and emails for those bookings keep working, even with DNS back.

**What does not need rollback:** the backfills and slugs (additive publicData), the new Console fields (batch A), promo codes (in the production database only).

---

## 11. Answers (fill in as they arrive)

- Sharetribe: detach and re-attach of the domain, downtime, Marketplace URL location, whether Extend gates the process push:
- Postmark: account approved? domain verified?
- Google: publishing status, verification status, brand verification:
- Stripe: any open actions? Radar rules?
- Old DNS TTL:
- Live bookings per week today (D8):
- Nylas plan limit vs expected coaches:
