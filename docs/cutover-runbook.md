# Cutover runbook: platform.heyrevie.com onto this code (Jan 11, 2027)

One ordered, dated checklist from Dec 17 to Jan 11 and the first week after. It does not replace `go-live-plan.md` (the phases and the Console change log) or `decisions.md`; it puts every step in date order with an owner, a place and a check. **No secrets in this file** (it syncs to Claude.ai): variable names and 1Password item names only.

*Written 2026-12-01 as a plan; nothing here has been run.* *Revised 2026-12-01: Pacific times, usage-based pricing, decisions D1 to D9 answered, API credits (section 12).* *Rescheduled 2026-12-17: cutover **Monday Jan 11, 2027**, code freeze **Friday Jan 15**, public announcement **Tuesday Jan 19**. Builds only this week and Dec 28 to 31; production setup Jan 4 to 8 (Sharetribe, Stripe, Nylas and Postmark are back from the holidays); rehearsal Thu Jan 7; Live data and Console batch A Fri Jan 8; nothing on weekends. None of the earlier Dec 9 to 18 tasks had been started.* Dec 17 is a Thursday, Jan 11 a Monday, the code freeze (Jan 15) a Friday, the public launch (Jan 19) a Tuesday.

**How to read a step.** `[ ]` to tick. **Who:** *Regan* (a dashboard or her own terminal) or *Claude* (code or a read-only check in this repo). **Where** is the exact screen or command. **Check** is how you know it worked; do not tick without it. Menu names in Sharetribe Console, Render, Postmark and Nylas are from memory and may have moved; the keys, variable names and commands are exact. Step numbers are never reused: **T6 and T12 (the Extend upgrade) and T8 (decision D8, settled) no longer exist**, because Sharetribe has moved Revie to usage-based pricing and there is no plan upgrade before Jan 11. T45 to T47 were added later. T1 to T3 and T46 date from Dec 1 (T46 is merged).

**Assumptions to confirm:** (1) times on Jan 11 are **Pacific Time** (Regan is in Los Angeles; PST is UTC−8, so UK is 8 hours ahead, shown in brackets in section 5); every other time in this file is a date only; (2) Live's `platform.heyrevie.com` is the Sharetribe-hosted frontend today (CNAME to `proxy.mysharetribe.com`); (3) Claude's shell can read only the `Revie Dev` vault, so anything that needs a Live secret is run by Regan (Render Shell, or her own terminal).

**The plan in one line.** Dec 17 to 18 and Dec 28 to 31 are **builds only**: Claude writes code, drafts and read-only audits, and Regan owes reviews, the Live client id and the one privacy fix (T5, five minutes). **Nothing is scheduled on any weekend, in Christmas week (Jan 11 to 27, an assumption: say if you will be working) or on Jan 1 to 3.** Production setup is **Mon Jan 4 to Wed Jan 6**, the rehearsal **Thu Jan 7**, Live data, Console batch A and the freeze check **Fri Jan 8**. Heaviest days: **Mon Jan 4 (T7, T9, T11, T17, about three hours), Tue Jan 5 (T13 to T16) and Fri Jan 8 (T25 to T32)**. Jan 9 to 10 is a weekend with no deploys and no Console edits. The day itself is Mon Jan 11, 06:00 to 11:00 PT.

---

## 1. Before anything starts: five things the brief gets wrong or leaves open

1. **There is no Stripe webhook to register.** Nothing in `server/` handles Stripe events (`server/apiRouter.js` has only the Nylas webhook route). Sharetribe receives Stripe's events itself. The Stripe work is: the live publishable key on our service, the live secret key in Live Console, and two dashboard checks (step T19). Do not add a Stripe webhook endpoint pointing at us.
2. **Live only needs release-7, not releases 3 to 6.** A transaction keeps the process version it started on, and Live has no transactions on 2 to 6; `go-live-plan.md` says "earlier releases first *if Live lacks them*", which is a defensive note, not a need. Pushing 3 to 6 means checking out old `process.edn` files from git and getting a stale one wrong. Plan: push the current `ext/transaction-processes/default-booking` once, alias `release-7`. (Your brief said "with all prior releases"; this departs from it. Say if you want parity of version numbers with Dev and I will add the pushes.)
3. **Dev and production would share one Nylas application, and that is a trap.** The Nov 4 decision put Dev on the EU production app. A Nylas webhook destination receives events for *every* grant in the application, so every Dev test booking would be POSTed to production (and every Live booking to Dev). Production's handler would record the booking and try `transition/operator-accept` on a Dev transaction id, which Live Sharetribe does not have, so it would answer with an error (I read `server/api/nylas/bookingSync.js`, which only skips a booking with *no* transaction id, not a foreign one). Nylas then retries and, from memory of its documentation, disables a destination that keeps failing for a few days: that destination is the one that confirms real bookings and processes cancellations. See decision D3.
4. **Existing Live sessions stop taking bookings on Jan 11, and that costs nothing (D8, accepted Dec 1: Live takes 0 bookings a week).** On the new code a fixed-length session that has not been set up shows "This coach isn't taking bookings yet". Every existing Live session is in that state until its coach connects Google Calendar, sets hours and has payout details. Coaches cannot connect early (the connect screens exist only in this code, and `ensureBookable` rewrites a listing's availability plan, which would change what the hosted site offers), so the coach email (T21, T26) is how they find out.
5. **The background jobs alone use about 86% of the 1 million API credits a month** (Sharetribe's usage-based pricing includes 1M). Three of them make the identical "all published listings" query every minute, and the promo recheck grows with every paid code use. The overage is cheap ($0.07 per 1,000 credits) but the headroom is not: see section 12 and T46.

---

## 2. Decisions (all answered by Regan on Dec 1)

| # | Decision | Answer | What it changes in this runbook |
|---|---|---|---|
| D1 | Process pushes to Live | **Release-7 only** (not 3 to 6; see 1.2) | T18 pushes the current `default-booking` once, alias `release-7` |
| D2 | Live listing approval (`listings.requireApprovalToPublish`) | **Stays off**; user approval at sign-up stays | Section 8 batch B item 1 changes nothing |
| D3 | Nylas applications | **Option A: Dev goes back to the free US Sandbox**; production keeps the EU app | T11 is the step-by-step task, Mon Jan 4 |
| D4 | "Walk away with" text on existing Live sessions | **Coaches write their own** in the new session editor. **No import script.** It goes in the coach email | T26 (email #2) and T21 (email #1); T30 no longer includes outcome text. A session with no outcome 1 just hides that section |
| D5 | Live's `timezone` listing field | **Yes**: turn `required` off at cutover, leave the field, remove it after the Zapier zap is checked (T27) | Section 8 batch B item 6 |
| D6 | Cutover time of day | **06:00 to 11:00 Pacific** (14:00 to 19:00 UK), gate at **08:30 PT**, on **Monday Jan 11** | Section 5 |
| D7 | How production deploys | **Yes**: `render.prod.yaml` (a second Blueprint so a Dev sync cannot touch production), service `revie-live`, database `revie-live-db`, `autoDeploy: false`, deployed by picking a commit by hand | T10, T13 |
| D8 | Existing Live bookings pause until each coach onboards (1.4) | **Accepted.** Live takes 0 bookings a week today, so nothing is lost. The coach email still goes out twice, Wed Jan 6 and Mon Jan 11 | none (T8 removed) |
| D9 | `REACT_APP_CSP` | **`report`** for the first week, read the reports, then flip to `block` | Section 7 |

---

## 3. Things with a waiting time, and the latest day to start each

| Item | Why it waits | Start | Latest start | Done when |
|---|---|---|---|---|
| **Sharetribe support ticket** (Hosting mode switch, Marketplace URL, rollback, whether a process push needs Custom code mode) | Their reply time is unknown; assume two working days, **longer over the holidays** (Finland's public holidays, from memory: Dec 24 to 26, Jan 1, Jan 6). There is no plan upgrade to wait for (usage-based pricing), so this is the only Sharetribe item with a wait | **Opened Dec 1 (T1).** If it was not, open it today | **Chase Mon Jan 4; the answers must be in by Fri Jan 8** | Written answers pasted into the "Answers" box at the end |
| **Postmark account approval and `heyrevie.com` DKIM / Return-Path** | A new Postmark account can send only to its own domain until they approve it; DNS verification takes up to a day | Dec 1 (T2), re-check Jan 4 | Mon Jan 4 | Postmark shows the domain verified and the account approved |
| **Google OAuth: brand and app verification** (the consent screen says "Revie") | Google's review takes weeks; changing redirect URIs on a verified app does not restart it, adding a scope would | Dec 1 (T2), re-check Jan 4 | Already late if not "In production, verified" | Step T20 passes with a Gmail account that is not a listed test user |
| **DNS TTL** on `platform.heyrevie.com` | The flip is only as fast as the *old* TTL; if it is 24 hours the lowering must happen 24 hours before | Mon Jan 4 (T17) | **Fri Jan 8**, and only if the old TTL is 24 hours or less (Fri evening to Mon 06:00 is about 60 hours) | `dig +short platform.heyrevie.com` shows TTL 300 and Regan has waited the old TTL out |
| **Nylas plan limit** (Essentials: 10 connected accounts in the pricing notes) | Soft launch is 3 to 5 coaches, Jan 19 is not; Nylas support is back from the holidays on Jan 4 | Mon Jan 4 | Mon Jan 11 | Plan covers the coaches you expect by Feb 28, or the upgrade is made |
| **Stripe** | Instant if the live account has no open actions; a Connect settings change can take days | Dec 1 (T2, look for banners); settings changes from Mon Jan 4 | **Wed Jan 6** (T19) | No "action required" in Dashboard, Connect enabled in live mode |
| **Render TLS certificate** | Issued only after DNS points at Render, minutes to an hour | Mon Jan 11 | n/a (it is on the day) | Render shows the domain Verified and a certificate |
| **Zapier zap check** (Sharetribe to Webflow) | I have not seen the zap | Tue Jan 5 (read it) | Fri Jan 8 (pause it) | T27 |
---

## 4. Checklist: Thu Dec 17 to Fri Jan 8 (builds only on Dec 17 to 18 and Dec 28 to 31; nothing on weekends)

### Thu Dec 17 (today): builds only
Regan owes: review and merge PR 64 (T3), the five-minute privacy fix (T5, recommended today), and, if it was never opened, the Sharetribe ticket (T1). Claude builds T10.

- [ ] **T3 · Merge PR 64** (this reschedule) once you have read it. PR 63 (T46, the cheaper polling) is already merged, so Dev has run the cheaper loops since the start of December and T45 can read the proof. **Who:** Regan. **Check:** PR 64 on `main`; `docs/cutover-runbook.md` on `main` says Jan 11.
- [ ] **T5 · Privacy fix on Live now, not at cutover. The one step I recommend doing today (Dec 17), and no later than Jan 4:** Live is public, so this is a live exposure, not a preparation step. Console, Users, user fields, `support`, `work`, `client_wants`: turn "show on profile page" off (Live's hosted frontend shows them publicly today). **Who:** Regan. **Check:** open a Live client profile signed out; the three answers are gone.
- [ ] **T10 · `render.prod.yaml`** (Claude, new PR, **built today, Dec 17**; Regan reviews and merges it by Mon Jan 4, because T13 reads it on Jan 5): a second Blueprint with the web service `revie-live` and `revie-live-db`, both Frankfurt, `autoDeploy: false`, same build and start commands as `render.yaml`, the fixed values and the `sync: false` list in section 7, and no `POSTMARK_SENDING_ENABLED` or `DISABLE_BACKGROUND_JOBS` value in the file (`sync: false`, so a Blueprint sync can never flip them back; that already happened once on Dev on Nov 17). It also adds a "production" paragraph to `docs/tech-constraints.md` and the sentence "Dev is `render.yaml`, production is `render.prod.yaml`" to `CLAUDE.md`. **Check:** `yarn format-ci` and tests pass; the PR changes no existing line of `render.yaml`.

### Fri Dec 18: builds only
Claude prepares the `render.yaml` PR for T11 step 1 and leaves it open and **unmerged**. Regan owes nothing.

- [ ] **T11 (step 1 only) · Prepare the `render.yaml` PR** (Claude): `NYLAS_API_BASE_URL` back to `https://api.us.nylas.com` and the "Moving Dev" paragraph in `docs/tech-constraints.md`. **Do not merge it before Jan 4** (see T11 step 1 below).

### Dec 19 to 27 and Jan 1 to 3: nothing
Weekends, Christmas week (Dec 21 to 25) and New Year are treated as days off: **no step is scheduled, and none can slip into them.** That is an assumption; if you will be working in Christmas week, tell me and I will pull T4 and T30 earlier.

### Mon Dec 28 to Thu Dec 31: builds only (Claude; Regan reviews)
Mon Dec 28: T4 (needs Live's public client id from Regan). Tue Dec 29: T30. Wed Dec 30: draft coach email #1 (T21) and #2 (T26) in `docs/`, for Regan to edit. Thu Dec 31: fix whatever the T4 diff found in section 8 and in the batch A and B lists; no Console edits.

- [ ] **T4 · Read-only dump and diff of Live's hosted config against Dev** (every asset: texts, branding, listing types, listing fields, user fields, search, transactions/commission, access control, maps). This is the safety net behind the Console list in section 8: that list comes from the logs and may be incomplete, and `onboarding-fields.md` says Live's options "were not checked". **When:** Mon Dec 28 (any earlier day if the client id is already in the chat). **Who:** Claude, after Regan gives me Live's client id (it is public: it is in the Live site's own page source; do not paste any secret). **Where:** Asset Delivery API, no login, nothing written. **Check:** `docs/cutover-live-diff.md` listing every difference; section 8 corrected against it. The same dump is run again at T25 and T32. Do not use `flex-cli assets push` on Live at any point: a push replaces the whole asset set.
- [ ] **T30 · Session lengths audit.** First run **Tue Dec 29** (builds only), re-run **Fri Jan 8**. Claude runs a read-only audit of every Live listing with price variants (the dump showed 47 variants over 46 listings: 60 min x24, 90 x16, 75 x4, 45 x2, 30 x1): every variant must have a name, a price and a `bookingLengthInMinutes`, because the server refuses a booking whose variant is missing or whose length does not match. **Check:** a table of any listing without a length (to fix in Console or by its coach) before Jan 11. The Nylas side makes one configuration per distinct length, so 45 and 75 are fine. (The outcome lines are not part of this: coaches write them themselves, T26. A session with no outcome 1 simply hides the "walk away with" section, so nothing breaks while they do.)
- [ ] **T21 and T26 · Draft both coach emails** (Claude, in `docs/`; Regan edits and sends them herself, from Klaviyo): see T21 and T26 on Jan 6 and Jan 8 for what each must say.

### Mon Jan 4: Sharetribe, Stripe, Nylas and Postmark are back (about three hours)
Start with the PR merges (T10, then T11 step 1 as the first action of T11), then T1 and T2, then T7, T9, T11, T17. T5 is the latest it can be done if it was not done on Dec 17.

- [ ] **T1 · The Sharetribe support ticket** (section 3; opened Dec 1, chase and read it on Jan 4). If it was never opened, open it on Dec 17 (T1 is also listed there): it is the one item whose wait Regan does not control. Ask, in this order: (1) What exactly does Console, Build, Advanced, **Hosting mode, Custom code mode** do to `platform.heyrevie.com` (CNAME today: `proxy.mysharetribe.com`)? Does the old site go down at once, is the switch reversible, and how fast? (2) Does **General, Domain, Marketplace URL** have to be set before or after the DNS change, and what depends on it? (3) Do a **process push** (`flex-cli`) and an **Integration API application** on Live need Custom code mode first, or can they be done while the hosted site is still serving? (4) Is anything else gated by the switch (listing approval, email sending, Stripe)? **Who:** Regan. **Where:** Console, Support. **Check:** ticket reference noted; written answers go into the "Answers" box.
- [ ] **T2 · Re-check the status of:** Postmark (approved? domain verified?), Google Cloud (consent screen "In production", verification "Verified", authorised domain `heyrevie.com`), Stripe (live mode, no action-required banners, Connect on). **Who:** Regan. **Check:** three yes/no answers written in the "Answers" box; any "no" becomes the first thing fixed.
- [ ] **T45 · Read the API credit usage, 10 minutes.** Console, **Dev** environment, the API credit usage page (the reference calls it "Query API credit usage"; the menu name is from memory), by endpoint and by day. Expect about 720 `listings/query` and 720 `transactions/query` calls a day for every day since PR 63 was merged and deployed to Dev (early December) and about 4,320 and 1,440 a day for the days before it (the old 60-second loops; the slug loop shipped about Dec 1). Seeing both proves the estimate in section 12 and the change. Then the same page for **Live** (what the hosted site uses today). Write both into the "Answers" box. **Who:** Regan. **Check:** the numbers match; if not, tell me the same day and I will redo the maths on real numbers. Also note whether Dev and Live count against separate 1M allowances (I have assumed they do).
- [ ] **T7 · Create Live's Integration API application**, the separate Console application (Build, Applications, Integration API), like Dev's `sharetribe_dev_nylas`. **Who:** Regan. **Check:** client id and secret in 1Password, vault `Revie`, item `sharetribe_live_integration` (fields `client_id`, `client_secret`). It can act as operator on every Live transaction, so it goes only onto the production service.
- [ ] **T9 · 1Password, vault `Revie`: create the production items** (names only; each value in `credential` unless stated): `sharetribe_live_sdk` (the existing `Sharetribe` item may already hold client id and secret: reuse it, do not duplicate), `sharetribe_live_integration` (T7), `nylas_live_api_key`, `nylas_live_client_id`, `nylas_live_webhook_secret` (filled at T14), `postmark_live_server_token`, `stripe_live_publishable_key`, `google_login_oauth_live` (only if a separate production SSO client is made, otherwise reuse `google_login_oauth` and add a redirect URI), `sentry_live_dsn`. **Who:** Regan. **Check:** every item exists; none of the values is in this repo, in `.env` or in a chat.
- [ ] **T11 · D3 option A: put Dev back on the free US Sandbox.** About an hour. **Why:** one Nylas application per webhook destination set means Dev's test bookings would reach production, and production's would reach Dev (section 1.3). **Who:** Regan; Claude does step 1 and helps with the rest. **Order matters: steps 1, 2, 3, then 4, all before T14 on Tue Jan 5.**
  1. **Claude, PR (prepared Fri Dec 18 and left open; merged only as the first action of T11 on Jan 4, because it flips Dev's `NYLAS_API_BASE_URL` to the US URL on the next Blueprint sync and Dev's EU key would stop working until step 2 is done):** in `render.yaml` change `NYLAS_API_BASE_URL` back to `https://api.us.nylas.com`. It is a fixed value in the Blueprint, so if you set the US value in the dashboard first, the next sync flips it back to EU (the same thing happened to `POSTMARK_SENDING_ENABLED` on Nov 17). Also update the "Moving Dev" paragraph in `docs/tech-constraints.md` to say Dev is on the US Sandbox again. **Check:** merged; Render's Blueprint sync shows only that one change.
  2. **1Password and Render, `revie-dev` service (Regan):** point Dev back at the old US Sandbox items, which were kept for this: the `nylas_sandbox_*` API key and client id items and `nylas_dev_webhook_secret` (open the vault and read the exact names; they are not repeated here). Set `NYLAS_API_KEY`, `NYLAS_CLIENT_ID` and `NYLAS_WEBHOOK_SECRET` in Render to those values, redeploy. Local `.env` gets the same three `op://Revie Dev/...` references and `NYLAS_API_BASE_URL=https://api.us.nylas.com` (edit it yourself; I do not open `.env`). **Check:** Render log shows the US base URL; `GET /v3/grants` against `api.us.nylas.com` from the Render Shell answers 200 (it proves the old key still works: Sandbox apps can lapse).
  3. **US Sandbox webhook destination:** in the `revie-dev` Render Shell, `GET $NYLAS_API_BASE_URL/v3/webhooks`. If the old destination (`zpppCExuEvsq74PBxQCbTm0228`) is still listed and `active`, keep it and make sure its triggers include `booking.created`, `booking.pending`, `booking.rescheduled`, `booking.cancelled`, `event.updated`, `event.deleted`, `grant.expired`, `grant.deleted` (`node scripts/nylas-add-grant-triggers.js` adds the grant pair). If it was deleted in November, create it again (`POST /v3/webhooks`, those eight triggers, `https://revie-dev.onrender.com/api/nylas/webhooks`), copy the new secret into `nylas_dev_webhook_secret` and Render's `NYLAS_WEBHOOK_SECRET` (it cannot be read back later) and redeploy.
  4. **EU app cleanup, the half that protects production (Regan):** in the **EU** application delete **Dev's webhook destination** (`GET /v3/webhooks` on `api.eu.nylas.com`: the one pointing at `https://revie-dev.onrender.com/...`; then `DELETE /v3/webhooks/{id}`) and delete the **Dev test grant** (`hello@revie.love`) so it does not use one of the Essentials plan's connected accounts. If Dev's destination stays, every production booking is POSTed to Dev's server once T14 creates production's. Do this from a terminal that has the EU key, not from the Dev service (which now holds the US one).
  5. **Reconnect the test calendar on Dev** (Regan): sign in as the test coach on Dev, Calendar page, connect `hello@revie.love` (Nylas branding on the consent screen is expected on the Sandbox). This writes a new `nylasGrantId`; the grant is part of each listing's signature, so the reconcile loop re-creates the configurations within two minutes; or run `node scripts/dev-resync-listing.js sync` for the Test Session listing `6aa17447-bd2d-4465-9a24-38498e5daa62` to do it at once.
  6. **Old EU test bookings:** any Dev transaction booked on the EU app keeps its `nylas_bookings` row but no longer exists in Nylas, so cancelling it from the order page fails. Cancel those in Console or let them complete (tech-constraints, "Moving Dev", step 6). **Check for the whole task:** a test booking on Dev gets its `booking.created` webhook on Dev (Render log) and **nothing appears on the production service after T14**; repeat that check once T14 is done.
- [ ] **T17 · Lower DNS TTL** on `platform.heyrevie.com` to 300 seconds, at the DNS host. Write down the old TTL and the time. **Who:** Regan. **Check:** `dig +noall +answer platform.heyrevie.com`.

### Tue Jan 5: the production service
- [ ] **T13 · Create the production services:** Render, New, Blueprint, point at the repo, "Blueprint file path" `render.prod.yaml`. Before the first deploy enter the `sync: false` values from section 7, with `REACT_APP_MARKETPLACE_ROOT_URL` = the service's own `https://revie-live.onrender.com` (the rehearsal address; it changes on Jan 11), `POSTMARK_SENDING_ENABLED=false` and **`DISABLE_BACKGROUND_JOBS=true`**. **Who:** Regan. **Check:** service live; `curl -sI https://revie-live.onrender.com/` is 200; the Postgres is Frankfurt with backups on (look at the plan's backup retention: the booking-to-transaction table cannot be rebuilt, Nylas does not return our metadata). Why jobs are off: the loops (coach traits every 60 s, slugs, promo, availability setup) start writing to **Live** listings and users the minute the service boots, before any dry run has been read.
- [ ] **T14 · Nylas webhook destination for production.** **Who:** Regan, in the production service's Render Shell (the API key is in its environment, so nothing is pasted anywhere). `POST $NYLAS_API_BASE_URL/v3/webhooks` with `trigger_types` `booking.created`, `booking.pending`, `booking.rescheduled`, `booking.cancelled`, `event.updated`, `event.deleted`, `grant.expired`, `grant.deleted` and `webhook_url` **`https://revie-live.onrender.com/api/nylas/webhooks`** (the Render hostname, not `platform.heyrevie.com`: it does not depend on DNS, so the flip and a rollback never touch it). The response holds `webhook_secret` once: copy it into 1Password (`nylas_live_webhook_secret`) and Render (`NYLAS_WEBHOOK_SECRET`) and redeploy. Then `node scripts/nylas-add-grant-triggers.js --dry-run` and without `--dry-run` (it only adds, so it is safe even though the call above already includes them). **Check:** `GET /v3/webhooks` shows this destination `active` with all eight triggers; a hand-signed bad request answers 401 (the Nov 2026 production proof in `CLAUDE.md`).
- [ ] **T15 · Postmark production server:** create the server, copy its token into `POSTMARK_SERVER_TOKEN`, then in the Shell `node scripts/postmark-create-templates.js --dry-run`, then without. It is create-only, so a fresh server gets all eight templates with the current wording (the "overwrite one template" notes in `go-live-plan.md` apply only to a server that already has old ones). If you hand-edited wording on Dev's Postmark server, say so now: use Postmark's own "push templates to another server" instead of the script. **Who:** Regan. **Check:** the Postmark template list shows `booking-confirmed-client`, `session-reminder-60h-client`, `session-reminder-client`, `session-reminder-coach`, `session-rescheduled-client`, `session-rescheduled-coach`, `calendar-reconnect-coach`, `calendar-invite-declined-client`. Sending stays off (`POSTMARK_SENDING_ENABLED=false`).
- [ ] **T16 · Sentry:** a separate project or at least a separate DSN for production. (`server/log.js` tags events with `REACT_APP_ENV`, which is `production` on Dev as well, so one DSN would mix them.) Alert rules by email to Regan for these tags: `nylas-booking-failed-declined`, `nylas-cancel-refused`, `nylas-orphan-booking-cancelled`, `postmark-confirmation-failed`, `postmark-confirmation-overdue`, `nylas-grant-expired`, `nylas-grant-check-suspicious`, `nylas-ensure-bookable-failed`. **Who:** Regan. **Check:** a test event from the Render Shell arrives and emails.
- [ ] **T27 (read only) · Open the Zapier zap** and note which Sharetribe fields it reads; do not pause it yet (that is Fri Jan 8). **Who:** Regan. **Check:** the note is in the "Answers" box.

### Wed Jan 6
- [ ] **T18 · Push release-7 to Live** (D1). **Who:** Regan, from her own terminal (flex-cli is logged in as her; Claude does not touch the key). Claude gives the exact command list; the push is a new version of `ext/transaction-processes/default-booking`, alias `release-7`. `npx flex-cli process list --process default-booking --marketplace revie1` first (read-only; note the version number); then `process push`, then `process create-alias --alias release-7 --version <n>`, with `--marketplace revie1`. The "template `booking-accepted-request` is unused" warning is expected. **Check:** `process list` shows `release-7`; Live's own transactions are unaffected (they stay on `release-1`); the current Live site still takes a test booking as before (only a new alias exists; nothing points at it yet). **If support says a process push needs Custom code mode first** (T1 asks), this step cannot happen on Jan 6 without taking the old site down: it moves to T36 on Jan 11, directly after the switch, and the rehearsal on Jan 7 then runs without release-7 (the booking test is skipped and re-run at T41).
- [ ] **T19 · Stripe:** (1) Dashboard, live mode, copy the publishable key into 1Password (`stripe_live_publishable_key`) and Render `REACT_APP_STRIPE_PUBLISHABLE_KEY`, and confirm it belongs to the same Stripe account as the secret key Live Console already holds (Console, Build, payments). A mismatch fails silently, as on Dev. (2) Dashboard, Radar rules: checkout no longer collects a billing address (the card field takes the postcode), so a rule that requires an address match would decline real cards. (3) Dashboard, Connect settings: the platform name and branding that coaches see on Express onboarding read "Revie". **Check:** the real-card booking at T23 is the proof.
- [ ] **T20 · Google, both clients:** add the redirect URIs (Google Cloud, Credentials). SSO client: `https://revie-live.onrender.com/api/auth/google/callback` now, `https://platform.heyrevie.com/api/auth/google/callback` on Jan 11. Nylas/calendar client: Nylas's EU callback is already there; the connect flow's own return address `…/api/nylas/callback` is registered in the Nylas dashboard, Application, Callback URIs: add the rehearsal address now, the real one on Jan 11. In Live Console create the **Google identity provider client** (the same client id as `REACT_APP_GOOGLE_CLIENT_ID`; the secret stays in the environment, not Console). **Who:** Regan. **Check:** the "Continue with Google" button works on the rehearsal address (T23). The calendar consent screen test: connect a Gmail account that is **not** a test user; the screen must say **Revie** (not Nylas), name the two calendar scopes and nothing about Gmail, and show no "unverified app" warning. Also confirm publishing status "In production" (a "Testing" app expires coaches' calendar access after 7 days).
- [ ] **T21 · Coach heads-up email #1** (first of two, see T26; sent **Wed Jan 6**, the draft is written Dec 30). **Who:** Regan (Klaviyo, marketing; not Postmark). **Check:** sent; replies go to hello@heyrevie.com. It says what is coming on Jan 11 and that on that day each coach will be asked to write three short "You'll walk away with" lines (D4).
- [ ] **T22 · First deploy, rehearsal address.** Deploy the commit to be cut over (a tagged commit on `main`, `autoDeploy` is off). **Who:** Regan, Render, Manual Deploy. **Check:** `https://revie-live.onrender.com/` renders; `curl -sD- http://…/api/auth/google -o /dev/null | grep -i location` shows a `client_id` that does **not** start `op%3A%2F%2F`; Render logs say the background jobs are disabled; Sentry has a "service started" event.

### Thu Jan 7: rehearsal on Live data (no DNS, jobs still off)
- [ ] **T23 · Rehearsal smoke test** on `revie-live.onrender.com` against Live: the six checks in section 9, with a **test coach and test client of your own** (a real Stripe Connect Express onboarding for the coach, in live mode; a real card, price as low as Stripe allows, then refunded). The test coach's session is public on the Live marketplace until you close it: name it plainly and close it in Console afterwards. **Who:** Regan, Claude watches Render logs and Sentry. **Check:** all of section 9 passes; the refund appears in Stripe.
  - Because jobs are off, the coach's session is not set up by the minute loop here; run it once by hand in the Render Shell instead: the Calendar page's own Save (`POST /api/nylas/sync-me`) does it for that coach.
  - Run `node scripts/promo-line-item-spike.js <listing-id> 15` here too (it asks for the test client's email and hidden password in the terminal), and keep the output: it proves Sharetribe accepts the promo line items on **Live** before a real code exists.
- [ ] **T24 · Fix anything T23 found.** Re-deploy. Re-run only the failed check.

### Fri Jan 8: data and Console, batch A (additive, invisible to the hosted site); the cutover-commit check (about four hours)
- [ ] **T25 · Console batch A on Live** (list in section 8): new fields and new options only. **Who:** Regan; Claude checks it afterwards with a fresh read-only dump (T4 again). **Check:** zero differences in the "batch A" rows of the diff.
- [ ] **T26 · Coach email #2** is drafted Dec 30 and final on Fri Jan 8 (sent on Jan 11 at T44): what changes, the three things each coach does (connect Google Calendar, set hours, add payout details), that sessions already booked on the old site stay as they are, and **the fourth: write your three "You'll walk away with" lines in the new session editor** (D4: there is no import script; each coach writes her own, 90 characters each, the first is required to save the session). Until she does, her session page simply has no outcomes section. **Who:** Regan.
- [ ] **T27 · Zapier:** open the zap (I have not seen it) and note which Sharetribe fields it reads; **pause it before the backfills** (every listing write would otherwise fire it); re-enable it on Tue Jan 12 and test with one real edit. **Who:** Regan.
- [ ] **T28 · Backfills, dry runs first**, in the production service's Render Shell (jobs are still off), each dry run read by you before its apply: `node scripts/coach-traits-backfill.js reverse --dry-run` (listings to empty profile fields; it will list unmapped options: fix those in Console, never by editing option keys), then `reverse --apply`, then `forward --dry-run`, `forward --apply`. Then `node scripts/coach-slugs-backfill.js --dry-run` (read every slug and every `-2` clash) and `--apply`. **Check:** the second run of each says nothing to do.
- [ ] **T29 · Promo codes** (Render Shell). `node scripts/promo-codes.js create NEWYEAR15 --percent 15 --first-session-only --expires "2027-02-28 00:00" --tz America/Los_Angeles --per-customer 1` and `node scripts/promo-codes.js create WELCOME10 --percent 10 --first-session-only --per-customer 1`. **NEWYEAR15 has no total cap on Live** (Dev's test code had `--max-uses 50`; it is left off here on purpose), so the only limits are one use per customer, first session only, and the expiry at **00:00 Los Angeles time on Sun Feb 28, 2027, so the last full day to use it is Sat Feb 27** (00:00 on the 28th is the instant the 27th ends; tell customers it ends Feb 27, never "Feb 28"). 15% is the ceiling in code and it comes out of Revie's commission, so the cost of an uncapped code is bounded per booking but not in total. Every paid use also adds a small, steady API-credit cost for 90 days (section 12, "Promo recheck"). **Check:** `node scripts/promo-codes.js list` shows both ACTIVE and NEWYEAR15 expiring `2027-02-28T08:00:00.000Z`.
- [ ] **T30 (re-run) · Session lengths audit again** on Live's current data (Claude, read-only): a listing a coach has changed since Dec 29 may have lost a length. **Check:** the table is empty or each row has an owner.
- [ ] **T31 · Inventory of open Live transactions** (Console, Orders): anything waiting for a coach to accept, and every accepted booking with a future date. They keep running on `release-1` after the flip (the coach's accept and decline buttons stay; payouts follow Sharetribe's own timers), but they are not on any Nylas calendar and get no Postmark reminder. Write the list; email those coaches and clients personally on Jan 11. **Who:** Regan.
- [ ] **T32 · Cutover-commit check (the code freeze itself is Fri Jan 15):** one commit chosen, tested (`yarn test-ci`, `yarn format-ci` green on it), the same commit already deployed to the rehearsal address. Take a **fresh read-only dump of Live's hosted config** (the "before" for rollback). **Who:** Claude (dump), Regan (decides the commit).

### Sat Jan 9 to Sun Jan 10: nothing
No deploys, no Console edits, no steps. Sunday evening: read Friday's output once more if you want to; nothing is owed.


Not listed above because there is nothing to do: **T46** is merged (Dec 1). T6, T8 and T12 do not exist (see the top).

### Done
- [ ] **T46 · Cut the polling that eats the API credits: built Dec 1, PR 63** (section 12 has the maths). One shared listings query every two minutes for reconcile, coach traits and slugs, the booking sweep every two minutes, promo rechecks hourly; tests count the calls over ten minutes. **Merged** (PR 63, Dec 1). **Check:** on Dev, Console's usage by endpoint shows about 720 `listings/query` and 720 `transactions/query` calls a day from the day after the merge (it was 4,320 and 1,440).

---

## 5. Monday Jan 11, hour by hour (Pacific time)

All times are **Pacific (PST, UTC−8)**; UK time is in brackets. The cutover window is **06:00 to 11:00 PT (14:00 to 19:00 UK)** and the **go/no-go gate is 08:30 PT (16:30 UK)**. Sharetribe support's hours are from memory (Finnish business hours): 06:00 PT is 16:00 in Helsinki, so assume nobody there answers after about 08:00 PT and have every answer in writing before you start (T33).

Open `docs/cutover-runbook.md`, the Render dashboard, Console (Live), the DNS host, Sentry and this repo's terminal in separate windows. **Point of no return: the first booking by someone outside the team.** Until then every step can be undone. Nobody outside the team is told to book before the announcement on Tue Jan 19.

| Time PT (UK) | Step | Who |
|---|---|---|
| **05:30** (13:30) | **T33 · Pre-flight.** Render prod green; Sentry quiet; jobs still off; `POSTMARK_SENDING_ENABLED=false`; the freeze commit deployed; Stripe key matches (T19); fresh "before" dump saved; the **old Marketplace URL value written down**; Sharetribe's written answers to the ticket at hand (Hosting mode switch and whether it can be reversed, Marketplace URL). Stop here if any of it is missing. | Regan, Claude |
| **06:00** (14:00) | **T34 · Set `REACT_APP_MARKETPLACE_ROOT_URL=https://platform.heyrevie.com`** on the service and let it rebuild (build-time variable: a restart is not enough). Add `https://platform.heyrevie.com/api/auth/google/callback` and `…/api/nylas/callback` to Google and Nylas (T20). **Check:** build done, `revie-live.onrender.com` still 200 (the webhook destination lives there). | Regan |
| **06:20** (14:20) | **T35 · Add the custom domain in Render** (`platform.heyrevie.com`). Render shows the DNS record it wants and cannot issue a certificate yet. Copy the CNAME target. | Regan |
| **06:40** (14:40) | **T36 · The Sharetribe switch.** Console (Live) → **Build → Advanced → Hosting mode → Custom code mode**. *From here the hosted site stops being the thing that answers (from memory; T1 asks exactly what happens). Do T37 immediately.* **Check:** Console shows Custom code mode. (If T1 said a process push needs this mode first: do T18's push now, then continue.) | Regan |
| **06:45** (14:45) | **T37 · DNS.** At the DNS host change the CNAME for `platform` from **`proxy.mysharetribe.com`** to the Render target from T35, TTL 300. **Check:** `dig +short CNAME platform.heyrevie.com` no longer mentions `proxy.mysharetribe.com`; Render shows the domain Verified and issues the certificate (minutes); `curl -sI https://platform.heyrevie.com/` is 200 with the new site's markup (view source: the `<title>` is the marketplace name). Rollback is still free. | Regan |
| **07:10** (15:10) | **T38 · Console (Live) → General → Domain → Marketplace URL** = `https://platform.heyrevie.com`, so emails and Stripe return links point at the new site. **Check:** the field shows it saved. | Regan |
| **07:15** (15:15) | **T39 · Console batch B on Live** (section 8), **in this order and the logo last** (the cream wordmark on the old white topbar was invisible; on the new maroon topbar the maroon one is). Then `notificationPrimaryButton` `#310416`. **Check:** reload the site; topbar, sign-up form (client: account type, name, email, password, age check, terms), search and a coach page all look right. | Regan, Claude re-dumps and diffs |
| **07:40** (15:40) | **T40 · Switch the system on.** Render, Environment: remove `DISABLE_BACKGROUND_JOBS`; set `POSTMARK_SENDING_ENABLED=true`; save (this redeploys). **Check, in the logs, within five minutes:** the coach-traits, slug and promo loops run and report "unchanged"/"nothing to do" (the backfills already did the work); no `nylas-ensure-bookable-failed`; no error from Postmark. A Sharetribe write you did not expect is a stop. | Regan, Claude reads logs |
| **07:45** (15:45) | **T41 · Production smoke test on the real domain**, section 9 tests 1 to 5 (test 6, the late cancel, is skipped on the day), with a **real card and your own test coach and client**: booking, email, promo code, reschedule, cancel, refund, the coach deleting the event. A coach whose session is not yet set up must read "isn't taking bookings yet". About 45 minutes; test 5 includes a five-minute wait. **Do not tell anyone yet.** | Regan, Claude watches |
| **08:30** (16:30) | **T42 · Go/no-go gate.** All of section 9 tests 1 to 5 green and no Sentry alert: go. Anything else: rollback (section 10) before anyone else books. | Regan |
| **08:45** (16:45) | **T43 · Tidy:** remove the rehearsal redirect URIs from Google and Nylas once T41 is green. Check the old `/u/{id}` and `/l/{slug}/{id}` links from heyrevie.com (Webflow) redirect to `/coach/...`. | Regan |
| **09:00** (17:00) | **T44 · Send coach email #2** (T26) and the personal notes from T31. Close the test session in Console. | Regan |
| **09:30 to 11:00** (17:30 to 19:00) | **T47 · Watch window.** Every 30 minutes: Sentry, the Render logs, `GET /v3/webhooks` shows the destination still `active`. At 10:30 do one more real-card booking and cancel it (the first coaches will be connecting by now). At **11:00** stand down: write the state into the changelog HANDOFF (what was done, anything left). | Regan, Claude |

**Tue Jan 12 to Thu Jan 14:** re-enable and test the Zapier zap (T27); read Live's API credit usage by endpoint each day and compare with section 12 (the loops should now cost about 7,300 credits a day); Console batch B on **Test** too, so it mirrors Live again (not blocking; do not use Test's "Copy changes to Live" for any of this, see 6 below); push release-7 to Test (optional); read Sentry daily; watch the first coaches onboard. **Fri Jan 15 code freeze.** The soft launch runs from Jan 11 to Jan 18 and follows `go-live-plan.md`. **Do not announce before Tue Jan 19.**

---

## 6. Things not to do

- **Do not use Console's "Copy changes to…" (Test to Live) for the cutover.** It would carry Test's access control (a private marketplace, listing approval on) onto a Live that is public with user approval on purpose, and Dev's cream wordmark before Live runs this code. Make the edits by hand from section 8.
- **Do not `flex-cli assets push` to Live.** It replaces the whole asset set.
- **Do not copy `BOOKING_PROCESS_ALIAS` from `render.yaml` before T18 has been done and checked.**
- **Do not leave the Dev webhook destination subscribed to anything it should not handle after Jan 11** unless D3 is C.
- **Do not switch Hosting mode to Custom code mode before T36.** From then until the DNS change lands (T37) the old site is down, and there is no Extend upgrade to do first (Sharetribe moved Revie to usage-based pricing), so nothing else gates it. Do not do it "to see what happens" on any earlier day.
- **Do not start the production background jobs before T40.** They are the biggest user of the monthly API credits (section 12) and they write to Live listings and users.

---

## 7. Production environment variables (names only)

Set in `render.prod.yaml` (not secret): `NODE_VERSION`, `NODE_ENV=production`, `REACT_APP_ENV=production`, `SERVER_SHARETRIBE_TRUST_PROXY=true`, `REACT_APP_SHARETRIBE_USING_SSL=true`, `REACT_APP_CSP` (D9), `REACT_APP_MARKETPLACE_NAME=Revie`, `NYLAS_API_BASE_URL=https://api.eu.nylas.com`, `BOOKING_PROCESS_ALIAS=default-booking/release-7`, `DATABASE_URL` (from `revie-live-db`).

Entered in the Render dashboard (`sync: false`). **B** = baked in at build time, so changing it needs a full redeploy:

| Variable | Comes from |
|---|---|
| `REACT_APP_MARKETPLACE_ROOT_URL` **(B)** | `https://revie-live.onrender.com` until Jan 11, then `https://platform.heyrevie.com`, no trailing slash |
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

Deliberately **not** set: `REACT_APP_MAPBOX_ACCESS_TOKEN` / `REACT_APP_GOOGLE_MAPS_API_KEY` (they come from the map asset in Console; confirm Live's map asset has a key in T4), `REACT_APP_GOOGLE_ANALYTICS_ID`, `REACT_APP_PLAUSIBLE_DOMAINS` (conversion tracking is the first thing cut if time is short, per `go-live-plan.md`; it is not on the Jan 11 path), `RSA_PRIVATE_KEY` / `KEY_ID` (Dev's Google SSO works without them), `BASIC_AUTH_*`, `SERVER_SHARETRIBE_CONSOLE_URL`.

---

## 8. Live Console changes (exact keys)

The complete list of Dev-only changes is `go-live-plan.md` ("Dev-only Console changes to apply to Test and Live at cutover"); this is that list sorted by when to do it. **T4's diff overrides it where they disagree.** Never rename or remove an option key.

**Batch A, Fri Jan 8, additive** (a new field or option the hosted site simply does not show, or shows harmlessly):
- User fields (create): `communication_style` (public, multiple choice, coach only, not in sign-up, same six options as the listing field), `coach_title` (short text, public, coach only; leave `required` off, it is required in code), `clients_love` (long text, public, coach only; `required` off, required in code).
- Listing fields (create): `outcome_1` (required), `outcome_2`, `outcome_3` (type `shortText`, public, labels "Outcome 1/2/3", not search filters, not shown as details), `prep_link` (short text, public, not required, not a filter, not shown as a detail, label "Prep link (optional)").
- Options (add): user `location` `australia-nz` "Australia & New Zealand"; user `personality_identifier` `perimenopause` "Perimenopause / menopause", `disabled` "Disabled", `caregiver` "Caregiver", `adhd` "ADHD", `autistic` "Autistic"; user `certifications` `emcc` "EMCC accredited coach"; listing `coachlocation` `australia-nz`; listing `identity` `perimenopause`, `disabled`, `caregiver`, `adhd`, `autistic` (same keys as the user side).
- **Compare Live's current options and labels first** (T4): they were never checked, and a coach's stored value under a key Live does not have is reported as unmapped by the backfill, not guessed.

**Batch B, Jan 11 at T39, changes what the hosted site shows** (so done at the flip, not before):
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

## 9. Smoke tests (rehearsal on Thu Jan 7, again on the real domain at T41)

Use your own test coach (Stripe Express onboarded, Google calendar connected, hours set) and test client, a real card, the lowest price Stripe allows, and a session more than 48 hours away.

1. **Book with a real card.** Pick a length, a time, pay. *Expect:* the order page goes from "Confirming" to "You're booked"; the event is on the coach's Google Calendar with a Meet link; the Postmark "You're booked" email arrives with the calendar file, in the client's timezone; `operator-accept` captured the payment (Console shows the transaction `accepted`); Stripe shows the charge captured.
2. **Promo code:** repeat with `WELCOME10`. *Expect:* "Promo discount (WELCOME10)" on checkout, the order page and the email; the coach's page shows the full price.
3. **Reschedule** (more than 48 hours out): confirm dialog, new time. *Expect:* event moved in Google, "Session moved" email, the order page and Sharetribe's booking show the new time (release-7 `update-booking`).
4. **Cancel** (more than 48 hours out). *Expect:* confirm step states the refund; event gone from the calendar; Sharetribe `canceled`; **Stripe shows the full refund**; cancellation emails to both.
5. **Coach deletes the event in Google Calendar** (a second booking): after five minutes, the client is refunded in full and told so.
6. **Late cancel** (a booking less than 48 hours out): charged, `late-cancelled`, no review prompts. Optional on Jan 7; costs a real charge, which pays out to the test coach.

Also: sign in with Google; a coach with no calendar sees the setup card and a client sees "isn't taking bookings yet"; `/u/{id}` redirects to `/coach/...`; a logged-out visitor to checkout is sent to sign in and returned.

---

## 10. Rollback

**A. A bad deploy** (code bug, the service is healthy): Render, the service, Deploys, **Rollback** on the previous good deploy. This changes code only: not environment variables (put back a changed variable by hand) and not the database, whose tables are created with "if not exists" and are additive. Bookings made meanwhile stay valid, because the booking table, Sharetribe and Nylas are untouched. Webhooks arrive at the Render hostname throughout.

**B. Abandoning the cutover** (before the first outside booking): DNS `platform` CNAME back to `proxy.mysharetribe.com`; Console, Build, Advanced, **Hosting mode** back to the hosted frontend (whether this is reversible, and how fast, is a question in T1: get the answer in writing, T33 stops the cutover without it); Console, General, Domain, **Marketplace URL** back to what it was (write the old value down at T33); and Console batch B undone in reverse (logo first, so the old white topbar is not left with a cream logo). Test bookings are cancelled in Console. Free.

**C. Abandoning after real bookings exist.** Do B, plus:
- Every booking the new code made is on `release-7`, a custom process the hosted frontend does not know (it has no `late-cancelled` state and shows release-7 transactions wrongly). The hosted site cannot cancel or reschedule them. Honour them: the event is on the coach's calendar and the payment is captured. Cancellations and refunds are done by an operator in Console (the operator `cancel` transition refunds in full); list them from `nylas_bookings` in the production Postgres.
- **Close every session the new code switched on** (`calendarBookingEnabled: true`): it carries a 24/7 availability plan (`ensureBookable` writes one so Sharetribe's check passes), and on the hosted site that is a bookable session with no calendar check, which would double-book the coach. At soft-launch size that is 3 to 5 listings, by hand in Console.
- Leave the production service and the Nylas webhook running so refunds and emails for those bookings keep working, even with DNS back.

**What does not need rollback:** the backfills and slugs (additive publicData), the new Console fields (batch A), promo codes (in the production database only).

---

## 11. Answers (fill in as they arrive)

- Sharetribe: what the Hosting mode switch does to `platform.heyrevie.com`, downtime, where Marketplace URL is set and when:
- Postmark: account approved? domain verified?
- Google: publishing status, verification status, brand verification:
- Stripe: any open actions? Radar rules?
- Old DNS TTL:
- Live bookings per week today (D8): **0** (Regan, Dec 1)
- Nylas plan limit vs expected coaches:
- API credits: Dev last-30-days usage by endpoint (T45): `listings/query` calls per day, `transactions/query` calls per day, total credits. Live today (the hosted site):
- Monthly page views on `platform.heyrevie.com` today (for section 12): **unknown but small** (Regan, Dec 1); section 12 uses the soft-launch guess of 5,000 a month
- Sharetribe: is "Hosting mode" reversible, how fast, and what the old address does in between:
- Sharetribe: do a process push and an Integration API application on Live need Custom code mode first?


---

## 12. API credits: what our own jobs and traffic will use (Dec 1 estimate, T45 and T46)

**What a credit is.** Sharetribe's usage-based pricing includes **1,000,000 API credits a month** in the plan. Every billable request costs a fixed number of credits by type, from Sharetribe's own table (<https://www.sharetribe.com/docs/references/api-credit-usage/>, read Dec 1; no "last updated" date is shown, and the pricing page says the model starts for existing customers on Dec 1, 2026). Past 1M, the overage is **$0.07 per 1,000 credits** for the next 2M, then $0.05, and so on (marginal tiers; their worked example, 8M credits, comes to $370, which I re-added and it checks out). Costs used here:

| Call | Credits |
|---|---|
| Integration API `listings/query`, `transactions/query`, `users/query` (heavy read) | **5** |
| `transactions/show`, `listings/show`, `users/show`, `current_user/show` (simple read) | 1 |
| `reviews/query`, `messages/query`, `timeslots/query` (standard read) | 2 |
| `listings/update`, `users/update_profile` (standard write) | 10 |
| `transactions/transition` (heavy write) | 15 |
| Authentication request | 1 |
| Asset Delivery API request (the hosted config and texts) | 0.5 |
| Image download | 1.5 each, and 340 the first time each image is requested in a calendar month |

The number of results does not change the price: a `listings/query` returning 46 listings costs the same 5 as one returning 1. Calls from a browser count the same as calls from our server (nothing in the reference excludes them), and most error responses are billed too (not 401, 429, 5xx or an unknown URL). Operations Sharetribe does not list cost nothing.

### What our own server does on its own (`server/jobs/index.js`)

A month is 30 days = 43,200 minutes. All of these run on the production service from Jan 11 07:40 PT (T40); until then they are off.

| Loop | Runs | Sharetribe calls per run when nothing has changed | Credits per run | **Credits a month** |
|---|---|---|---|---|
| **Booking sweep** (finds paid bookings that never got confirmed) | every 60 s | 1 `transactions/query` (one page: fewer than 100 paid-unconfirmed) | 5 | 43,200 × 5 = **216,000** |
| **Reconcile** (keeps each coach's sessions bookable) | every 60 s | 1 `listings/query` of all published listings with authors (46 listings fit one page of 100) | 5 | 43,200 × 5 = **216,000** |
| **Coach traits** (copies profile answers onto listings) | every 60 s | the same `listings/query` again | 5 | **216,000** |
| **Slugs** (readable links) | every 60 s | the same `listings/query` a third time | 5 | **216,000** |
| *Subtotal of the four polling loops* | | | | **864,000** |
| Per-coach work inside reconcile, traits and slugs when everything is in step | | 0 (reconcile compares a stored signature, traits and slugs only write when a value differs) | 0 | 0 |
| **Promo recheck** | every 60 s picks rows not checked for 5 min | 1 `transactions/show` per **paid** promo use from the last 90 days | 1 | 288 a day = **8,640 a month for each paid use**, for 3 months |
| Grant health check (Google connections) | once a day, and once per deploy | `users/query`, 5 per 100 users; ~500 users = 5 pages | 25 | ~40 runs × 25 = **1,000** |
| Emails, event-id backfill, booking-time sync, calendar deletions | per booking | 1 `transactions/show` each, bounded at 10 to 20 per minute; ~100 bookings × ~6 = 600, plus 15 per reschedule | | **under 1,000** |

So **the four polling loops alone cost 864,000 credits a month, 86% of the free allowance, and they cost it even if nobody ever visits the site.** (A 31-day month adds 3%.) Three of the four ask Sharetribe exactly the same question every minute. The promo recheck is small to start but is the only one that grows with success: **20 paid uses in the window = 172,800 credits a month; 100 = 864,000**, because each paid use is re-read every 5 minutes for 90 days (it exists to notice a later full refund). NEWYEAR15 has no total cap (T29), so this can grow.

### Normal traffic (a guess; I do not have your page views, see "Answers")

Per page view, adding up the reference: three hosted-config asset requests on each server-rendered load (3 × 0.5 = 1.5; our asset cache is off by default, `TTL=0`), the token and `current_user/show` (~2), the page's own data (~3: `listings/show` 1, a reviews or users call 2, a search `listings/query` 5), about six images at 1.5 (9), and the booking panel's availability calls on listing pages (~9 on about one view in five, ~2 averaged). **≈ 18 credits per page view.** Plus a one-off per month for each image's first request: ~120 images (46 sessions at about two each, 25 coach photos) × 340 = **40,800**. Plus ~100 credits per booking (`initiate`, `confirm`, `operator-accept`, `update-booking`, reads).

### Totals, before and after the change

| Scenario (30-day month) | Polling loops | Promo recheck | Other jobs | Page views × 18 | Images, bookings | **Total** | Over 1M | Overage cost |
|---|---|---|---|---|---|---|---|---|
| **Soft launch now:** 5,000 views, 20 paid promo uses, 20 bookings | 864,000 | 172,800 | 2,000 | 90,000 | 40,800 + 2,000 | **≈ 1.17M** | 0.17M | **≈ $12** |
| **Busy:** 20,000 views, 100 paid promo uses, 100 bookings | 864,000 | 864,000 | 2,000 | 360,000 | 40,800 + 10,000 | **≈ 2.14M** | 1.14M | **≈ $80** (1.14M × $0.07 per 1,000) |
| Soft launch **after T46** | 216,000 | 14,400 | 2,000 | 90,000 | 42,800 | **≈ 0.37M** | none | $0 |
| Busy **after T46** | 216,000 | 72,000 | 2,000 | 360,000 | 50,800 | **≈ 0.70M** | none | $0 |

(Polling after T46 = shared listings query every 2 minutes, 21,600 × 5 = 108,000, plus sweep every 2 minutes, 21,600 × 5 = 108,000. Promo after T46: 720 a month per paid use, 20 uses = 14,400, 100 = 72,000.)

**Reading it.** The money is not alarming (tens of dollars a month even in the busy case), but the loops would consume the whole allowance before a single coach is onboarded and leave no room for growth, and the $12 to $80 buys nothing. They are close enough to 1M that the change is worth making; it is small. The same four loops also run on **Dev**, against Dev's own allowance, which is a free measurement (T45): Dev's usage page should already show about 4,320 `listings/query` and 1,440 `transactions/query` calls a day (for days since the slug loop shipped, about Dec 1). If that does not match, this whole section is wrong and I redo it on real numbers before Jan 5.

### The smallest changes (task T46: built Dec 1, PR 63)

1. **One listings query shared by reconcile, traits and slugs, run every two minutes** instead of three identical ones every minute. The three queries are already identical (`states: published`, `include: author`, `perPage: 100`), so each pass takes the fetched list as an optional argument (the scripts and tests that call them keep working because the argument defaults to fetching). 3 × 216,000 → 108,000. What users see: a freshly published session becomes bookable and gets its readable link within two minutes instead of one. Saving: **−540,000 a month.** The immediate paths are untouched: saving hours on the Calendar page and connecting a calendar call the setup directly.
2. **Booking sweep every two minutes** instead of every minute. The sweeper already ignores bookings younger than two minutes, so a closed-tab payment is recovered in 4 minutes at worst instead of 3. 216,000 → 108,000. Saving: **−108,000.**
3. **Promo recheck hourly instead of every 5 minutes** (`PAID_RECHECK_MS`). A later full refund releases the code use within the hour instead of within 5 minutes; nobody sees the difference. 8,640 → 720 a month per paid use. Saving at 100 uses: **−792,000.**

Together: **−648,000 a month from the loops, plus up to −792,000 from the promo recheck**, taking the soft-launch estimate from 1.17M to 0.37M. Judgement calls for you: the two-minute interval (I think a minute of extra delay on a new session is fine; if not, only change 1's *sharing* and keep 60 seconds: that alone saves 432,000), and the hourly recheck.

**Built as PR 63**, with `server/jobs/index.test.js` counting the calls over ten steady minutes: 5 listings queries and 5 booking queries, where the old intervals made 30 and 10. Soft-launch estimate with it: **about 0.37M credits a month, against 1.17M before** (the busy case 0.70M against 2.14M).

**Considered and not recommended.** *Sharetribe events instead of polling:* `events/query` is also a 5-credit heavy read, so it saves nothing unless polled less often, and Dev keeps events only 7 days (Live 90), which is why the reconcile loop compares state. *Webhooks from Sharetribe:* I do not believe it offers them (from memory), so there is nothing to subscribe to. *Caching assets* (`TTL=300` in the environment, no code): the hosted config and texts are re-fetched on every server-rendered page, 1.5 credits a view; a 5-minute cache would cap that at about 13,000 a month (3 assets × 8,640 five-minute windows × 0.5) whatever the traffic. That saves nothing at 5,000 views (the asset cost is only 7,500) and about 17,000 at 20,000, and it means a Console text or setting change takes up to 5 minutes to show, which would confuse cutover day. **Not worth doing: leave it unset.** *Images:* the unique-image charge and the per-image cost belong to Sharetribe's CDN and cannot be changed from our code; the lever is fewer images on a search page (a design question, not a cutover one).

### How we will know

- **Mon Jan 4 (T45):** Dev's usage since PR 63 was merged shows the after-T46 rates, and the days before it show the old ones, or the numbers are redone.
- **Two days after T46 is on Dev:** about 720 `listings/query` and 720 `transactions/query` a day.
- **Jan 12 to 14:** Live's usage by endpoint, daily. Expected from the loops after T46: about 7,300 credits a day (218,000 ÷ 30); anything near 29,000 a day (what the old loops cost, 866,000 ÷ 30) means the change did not reach production.
- **Feb 11 to 12:** the first month's total (Jan 11 to Feb 10) against the table.
