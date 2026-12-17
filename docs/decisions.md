# Decisions

Newest first. Each entry is a "### DECISION:" block pasted from the planning
project. Do not put secrets in this folder; it is synced to Claude.ai.

Newest at the top. When the planning project settles something, it produces a `### DECISION:` block; add it here. This folder syncs to the Claude project via GitHub.

---

### DECISION: Find a coach goal chips are pick-any
**Date:** Dec 17, 2026 (replaces the Nov 25 design's "pick one")
**Decision:** The "What do you want to work on?" question on Find a coach is pick-any, like the shared-experience question: tapping a goal toggles it, "Not sure yet" clears every goal and is never on together with one, and the hint reads "Pick any." A coach shows if any of her bookable sessions is in any picked goal; coaches who cover more of the picked goals come first. One goal reads with its own headline phrase, two or more with "ready to help you grow." The address takes a list (`?goal=career,wlb`); an old single `?goal=career` link is the same thing. On a phone the "Work on" button names one goal, or "{N} goals".
**Why:** People rarely have one goal, and a session in any of them is a fair answer. Pick-one forced a choice the client may not want to make.
**Affects:** `src/containers/FindACoachPage/` (`findACoachHelpers.js`, `ChooserBand.js`), `docs/design/find-a-coach/` (the canvas still shows "Pick one."; the build departs from it), `docs/tech-constraints.md` "The Find a coach page". Same change renames the chip "Find balance" to "Balance work and life" (phrase "balance work and life."), the Dec 1 design decision that this PR had missed.

---

### DECISION: Find a coach asks Sharetribe once, and shows free times from a cached server answer
**Date:** Dec 17, 2026
**Decision:** The `/s` page makes one `listings.query` per view and groups by coach in the browser. The two things a card needs that the listing does not hold, the soonest free time of a session and a coach's review ratings, come from one cached `GET /api/find-a-coach/details` for the whole page (Nylas for times, 10-minute memo; reviews 1-hour memo; a shared 10-minute listings snapshot). No polling, no per-card availability call.
**Why:** The brief says "soonest free time on each card" and "one listings query per page view, mind the credit budget". Honouring both per card would cost about eight times the credits of the page (`listings.show` + `timeslots.query` per session); one cached batch call keeps the cost to about 86,400 credits a month for reviews at 60 coaches plus 5 per page view (numbers in `docs/tech-constraints.md`, "The Find a coach page"). The price is that "Next available" is Nylas's free time and does not subtract slots Sharetribe holds, so it can be a little optimistic; the session page is exact.
**Affects:** `server/api/findACoach/`, `src/containers/FindACoachPage/`, `docs/tech-constraints.md` "The Find a coach page" (the credit arithmetic is there; it is not in the runbook's section 12).

### DECISION: Rehearse on Test, not Live; Live data work happens after the Hosting-mode switch
**Date:** Dec 17, 2026
**Decision:** Sharetribe says Hosting mode must be enabled "before you can connect your custom application to your Live environment", so nothing in this repo can read or write Live until Mon Jan 11's switch. The Jan 7 rehearsal therefore runs on the **Test** environment (switched to Hosting mode; the production Render service temporarily holds Test's client id, Integration API credentials and Stripe test keys, then Live's at T34 on Jan 11), and the Live backfills, promo codes (NEWYEAR15, WELCOME10), the promo spike and, if it cannot read Live earlier, the session-length audit all move to Jan 11 after the switch. Jan 11's order keeps the outage to minutes on the assumption that the hosted site stops the moment Hosting mode is switched: TTL 300 on Sun Jan 10; Live values and the domain already on Render; then switch, CNAME, Marketplace URL, wait for the certificate, smoke test, then backfills and promo codes. **No Sharetribe support ticket** (T1 dropped); the T5 privacy fix was done on Nov 18. The six remaining builds (Find a coach, client sign-up and log in, coach onboarding with separate LinkedIn and Instagram fields, the small-jobs PR, Messages with the Message pop-up, the link-preview share card) are scheduled Dec 17 to Jan 6, using Dec 21 to 23 (about an hour a day of Regan's time); **Messages and the share card may slip past the cutover, everything else must be merged and tested by Wed Jan 6.**
**Why:** The earlier plan rehearsed on Live and ran the backfills on Jan 8, both before the switch, which could not have worked. Sharetribe's page is silent on reversibility, so the rollback in runbook section 10 is an assumption, and that is accepted.
**Affects:** `docs/cutover-runbook.md` (sections 1.6, 3, 4, 5, 6, 7, 8, 9, 10, 11; new T48 to T57), `docs/go-live-plan.md`, `docs/tech-constraints.md` ("Hosting mode"), `CLAUDE.md` (Test is no longer a mirror of Live from Dec 23 to Jan 6). Costs: the live-mode Stripe path and Live's real data are first exercised on cutover morning; Test's hosted preview stops; Test's Console is set up by hand (runbook T50). The gate stays 08:30 PT but judges only the booking loop.

---

### DECISION: Cutover moved to Mon Jan 11, 2027, announce Tue Jan 19
**Date:** Dec 17, 2026
**Decision:** Switch Live to this codebase on **Monday Jan 11, 2027** (06:00 to 11:00 Pacific, go/no-go gate 08:30 PT); code freeze **Friday Jan 15**; soft launch Jan 11 to Jan 18; public announcement **Tuesday Jan 19**. Supersedes "Cutover moved one week: Live on Dec 21, announce Jan 8" below. Nothing from the Dec 9 to 18 preparation had been started when this was decided. The new shape: builds only (Claude's code, drafts and read-only audits; Regan reviews) on Dec 17 to 18 and Dec 28 to 31; production setup Mon Jan 4 to Wed Jan 6 (Sharetribe, Stripe, Nylas and Postmark are back from the holidays); rehearsal Thu Jan 7; Live data, Console batch A and the cutover-commit check Fri Jan 8; **nothing on weekends**, and nothing scheduled in Christmas week or on Jan 1 to 3. NEWYEAR15 on Live: expiry `2027-02-28 00:00` America/Los_Angeles (the instant Feb 27 ends, so the last full day is Sat Feb 27), no total cap, one use per customer, first session only.
**Why:** The holiday weeks are not a time to touch Live, and the vendors whose answers gate the switch (Sharetribe support, Stripe, Nylas) are slow or away until early January. Moving the date is cheaper than doing the production setup over Christmas.
**Affects:** `docs/cutover-runbook.md` (every date, the section 3 waiting table, T29's NEWYEAR15 command), `docs/go-live-plan.md`, `CLAUDE.md` and `docs/tech-constraints.md` (the "edit Dev's Console directly until cutover" rule now ends Jan 11). The one step recommended before January is T5, the Live privacy fix for `support`, `work` and `client_wants`, because Live's hosted site shows them publicly today.

---

### DECISION: Cutover moved one week: Live on Dec 21, announce Jan 8
**Superseded Dec 17, 2026 by "Cutover moved to Mon Jan 11, 2027" above; kept for the record.**
**Date:** Dec 1, 2026
**Decision:** Switch Live to this codebase on Monday Dec 21 (06:00 to 11:00 Pacific), code freeze Saturday Dec 26, public announcement Friday Jan 8, 2027. Supersedes the dates in "Cut over Live on Dec 14, announce Jan 1" below; every date in `docs/cutover-runbook.md` moved one week except Dec 1's. Live takes 0 bookings a week, so existing sessions pausing at the cutover costs nothing (runbook D8). Page views are unknown but small; the credit estimate uses 5,000 a month.
**Why:** Regan is away Dec 2 to 8 and nothing in the plan needs her then; the preparation runs Dec 9 to 18.
**Affects:** `docs/cutover-runbook.md`, `docs/go-live-plan.md`, `CLAUDE.md` and `docs/tech-constraints.md` (the "until the cutover, edit Dev's Console directly" rule now ends Dec 21). Christmas Day is the Friday after the cutover, so support at Sharetribe, Nylas, Postmark and Stripe is thinner for the first week, and the soft launch is Dec 21 to Jan 7. NEWYEAR15 still expires 1 Feb 2027 (T29), which now leaves three and a half weeks after the announcement; revisit before Dec 18.

---

### DECISION: No landing page; the root sends people where they belong
**Date:** Dec 1, 2026
**Decision:** The template's landing page is deleted. `platform.heyrevie.com/` redirects: visitors and clients to Find a coach (`/s`); a coach to her sessions (`/listings`), or to the setup step she has not finished (no calendar connected: `/account/calendar`; no payout account: `/account/payments`). The logo in every topbar goes to `/s`. The route keeps the name `LandingPage` (it means "home" in about two dozen redirects); the five `biketribe-*` images are deleted and `configBranding.js` uses the `revie-*` ones. Judgement calls: there is no setup-checklist page, so the first unfinished step stands in for it; and a footer replaces the template's on every page except checkout.
**Why:** The marketing site is heyrevie.com, so a second front page on the platform has nothing to say; a client's useful first screen is the coach list, a coach's is her own work.
**Affects:** `server/api/root/rootRedirect.js`, `src/containers/RootRedirect/`, `src/routing/routeConfiguration.js`, `src/components/ReviFooter/`, `docs/tech-constraints.md` "The site footer, the root address and the logo". From the Dec 1 design review.

---

### DECISION: A coach's link is built from her public display name
**Date:** Dec 1, 2026
**Decision:** Supersedes the first-name-and-initial rule in "Readable links for coaches and sessions" below. A coach's slug is her **public display name** (the name shown on her profile), lowercase, accents stripped: "Dev" is `/coach/dev`, "Julia S." is `/coach/julia-s`. Only when she has no display name (or it has no usable letters) does it fall back to first name + last initial. A clash still gets `-2`, `-3`. A coach whose existing slug differs gets the new one as current and the old one keeps redirecting; changing the display name later does the same.
**Why:** The link should read like the name her clients see on her profile, not like a name she may not have chosen to show.
**Affects:** `server/api/slugs/slugify.js` (`coachSlugBase`), `ensure.js`, `sync.js`; `docs/tech-constraints.md` "The coach profile page and readable links". Session slugs are unchanged.

---

### DECISION: Readable links for coaches and sessions
**Date:** Dec 1, 2026
**Decision:** A coach's profile is `/coach/{first-name}-{last-initial}` (lowercase, accents stripped; a clash gets `-2`, `-3`) and a session is `/coach/{coach-slug}/{session-slug}` (from its title, unique per coach). The slug is stored in our Postgres and made when a coach publishes her first session. These URLs render the pages themselves (server-side, with the right title and canonical URL); the old `/u/{id}` and `/l/{slug}/{id}` links 301 to them. A rename makes a new slug and the old ones keep redirecting forever. Coaches cannot edit a slug. Every place Revie links to a profile or session uses the new address; there is a "Copy your link" control on a coach's own profile and "Copy session link" on each of her sessions.
**Why:** A link a coach can paste into an email or an Instagram bio should read like her name, not a UUID, and profiles are a primary SEO surface.
**Affects:** `server/api/slugs/`, `server/dataLoader.js`, `server/index.js`, `src/util/slugLinks.js`, `src/containers/SlugRoutes/`, every link listed in `docs/tech-constraints.md` "The coach profile page and readable links". The profile URLs backlog item in CLAUDE.md is done by this (without a slug field coaches can edit).

### DECISION: Review score shows from 3 reviews
**Date:** Nov 25, 2026
**Decision:** The session page shows an average rating (the mean of the 1 to 5 ratings, one decimal, so 34 across 7 reviews reads 4.9) only once the session has 3 or more reviews. With 1 or 2 reviews the review cards show with no score, and the hero badge reads "★ N reviews". With none, nothing changes: the reviews section is hidden and the badge reads "★ New to Revie".
**Why:** One or two ratings are an anecdote, and a "5.0" built on a single review claims more than it knows.
**Affects:** `reviewScore()` in `src/containers/ListingPage/SessionPage/sessionPageHelpers.js`, the hero badge, the reviews section. Recorded from the chat with Regan; the design canvas does not show this rule.

### DECISION: Session page updates after jobs A and B
**Date:** Nov 25, 2026
**Decision:** The approved canvas was updated after review (Nov 24 to 25) and the page follows it:
- The section eyebrows (label and rule) "The session", "The coach", "Reviews of this session" and "The details" are removed. The hero's "SIGNATURE SESSION · ..." label stays.
- When the session has reviews, a hairline and extra top space separate the reviews from "Get to know {name}."
- The coach quote card carries the coach's photo, large, clipped to a wavy shape (one shared component, `WavePhoto`, which the coach profile will reuse), with her name in capitals, her pronouns in the hero's soft pill (if set) and an outlined "See {first name}'s profile" button.
- "Before your session" is a chartreuse callout with maroon text and no border, showing the session's `pre_work` text; hidden when empty.
- The desktop booking panel scrolls inside itself (`max-height: calc(100vh - 48px)`) so the Book button stays reachable when "More dates" opens the calendar.
- Account menu labels: "Profile settings" becomes "Edit your profile", "Account settings" becomes "Account and payments", the coach's "Calendar" becomes "Calendar and hours".
**Why:** The design chat settled these after reading the built pages in review.
**Affects:** `src/containers/ListingPage/SessionPage/`, `src/components/WavePhoto/`, `src/components/OrderPanel/BookingPanelParts.module.css`, `docs/design/session-page/`. Recorded from the chat with Regan; written from the task brief, as the pasted block did not arrive with it.

---

### DECISION: Coach photos are cropped in the browser
**Date:** Nov 24, 2026
**Decision:** The coach photo is the "sticker" capsule from the approved session page design: the photo in a pill-shaped frame tilted -3 degrees over a chartreuse pill offset and tilted +4 degrees, no border or frame. The photo is cropped in the browser (`object-fit: cover`, `object-position: 50% 25%`, so the face sits near the top), not on Sharetribe's side, and a coach is never asked to position it: no help text on the upload, no "position your photo" step. Pages ask Sharetribe for the profile image in its original shape (custom `scale-small`, 400px wide, and `scale-large`, 800px wide, image variants) instead of the template's centre-cropped square variants, which can cut the top of a head off in a tall capsule. With no photo the same capsule is lavender with the coach's initials in maroon (TT Commons Pro Bold, about 30% of the capsule's width), never the template's grey default avatar. One shared component, `CoachPhoto`, is used for it; the session page hero uses it now, the profile page, checkout summary and session cards will reuse it later.
**Why:** A square centre crop is the wrong shape for a tall capsule, and asking coaches to position a photo is a step most will skip or get wrong. Cropping in the browser fixes the shape once, for every coach.
**Affects:** `src/components/CoachPhoto/`, `src/util/profileImageVariants.js`, the listing page query (`ListingPage.duck.js`), the profile form (photo help text removed). Recorded from the chat with Regan.

### DECISION: The session page design is approved, and the words on it are fixed
**Date:** Nov 16, 2026 (approved); recorded Nov 24, 2026
**Decision:**
- **Session page design approved (Nov 16).** The canvas "Revie session page, desktop & phone" (a copy is in `docs/design/session-page/`) is the design for the session page (`/l/...`). Built in two jobs: A (topbar, hero and page sections), then B (booking panel, phone sheet, can't-book states).
- **Title bold after the last comma.** A session title is Regular weight with everything after its last comma in Bold; a title with no comma is all Bold.
- **Coach traits are entered on the profile and copied to sessions** (the Nov 18 decision stands; the session page reads them from the coach's profile).
- **"Lived experience" is the label for identity tags.**
- **No "sale", "order", "request" or "listing" wording anywhere a person can see it.** Code, route names and ids keep the template's names; only what is shown changes.
**Why:** One approved reference stops the page being re-argued component by component, and one vocabulary keeps a coaching product from reading like a shop.
**Affects:** `src/containers/ListingPage/`, `docs/design/session-page/`, visible strings. Recorded from the chat with Regan, not pasted from the planning project.

### DECISION: A coach whose Google connection breaks is not bookable, and is told once
**Date:** Nov 24, 2026
**Decision:** When a coach's Google Calendar connection stops working (Nylas `grant.expired` or `grant.deleted`, or found by a daily check), their sessions stop being bookable the same way as "no calendar connected" ("This coach isn't taking bookings yet"); no new booking or price check can start. Existing bookings are untouched. The Calendar page and the setup card ask her to reconnect, and she gets one email per break ("Reconnect your calendar to keep taking bookings"), not daily. Reconnecting clears it within a minute, with no second email. Sentry tag `nylas-grant-expired`, coach id only.
**Why:** Before this the Calendar page still said "connected", sessions still looked bookable, and a client could pay for a time that could not be put on the calendar.
**Affects:** `server/api/nylas/grantStatus.js`, `grantHealth.js`, the Nylas webhook destination (two new triggers), the Calendar page, the session setup card, a new Postmark template. Recorded from the chat with Regan, not pasted from the planning project.

### DECISION: ADHD and Autistic are lived-experience options; there is no AuDHD option
**Date:** Nov 19, 2026
**Decision:** `adhd` ("ADHD") and `autistic` ("Autistic") are added to the profile field `personality_identifier` and the listing field `identity`, with the same key on both sides. The existing `neurodivergent` / `neurdivergent` keys stay and are relabelled "Neurodivergent". A coach who is both picks both.
**Affects:** `server/api/coachTraits/traits.js`, Console on Dev (and Test and Live at cutover). Recorded from the chat with Regan.

### DECISION: The gender question is optional, private and on the account page
**Date:** Nov 19, 2026
**Decision:** "How do you identify?" (private user field `identity`) is never asked at sign-up and never shown on any page or copied to listings. It was removed everywhere on Nov 18, then brought back on Nov 19 as an optional question on the account page for coaches and clients, with the help text "Optional. Only Revie sees this. It helps us match you with the right coach." Stored answers are kept.
**Affects:** `src/util/userFieldPolicy.js`, the account page. Recorded from the chat with Regan.

### DECISION: Client sign-up is minimal, client answers stay private, and search never ends empty
**Date:** Nov 19, 2026
**Decision:** Client sign-up asks only account type, name, email, password, the age check and terms (location is asked of coaches only, in code; the other client questions leave sign-up in Console and their stored answers are kept). A client's `support`, `work` and `client_wants` are never shown on a public profile. A search with fewer than three matches also shows "Other coaches you might like" (published, calendar-bookable sessions, no repeats).
**Affects:** `src/util/userFieldPolicy.js`, the search page, Console (Dev now, Test and Live at cutover). Recorded from the chat with Regan.

### DECISION: Coach traits are asked once, on the profile, and copied to every listing
**Date:** Nov 18, 2026
**Decision:** A coach's identity tags, languages, location and communication style are asked once on her profile (the first three already existed as user fields; communication style is new) and copied by the server onto each of her listings as `identity`, `language`, `coachlocation` and `communication_style`. Only the public fields are copied (never the private gender field); option keys that differ between profile and listing are translated in code, not renamed in Console; an empty profile answer never clears a listing value. The four are hidden from the session editor and required of coaches in code. `structure` stays per session. Coach sign-up is slimmed (certifications and gender move to the profile).
**Why:** Sharetribe search can only filter on listing fields, never on the author's profile; asking the same question twice (profile and every session) was the onboarding problem.
**Affects:** `server/api/coachTraits/` (profile-save endpoint, a 60-second loop, `scripts/coach-traits-backfill.js` forward and reverse), the session editor, the profile form, `docs/onboarding-fields.md`. Recorded from the chat with Regan.

### DECISION: Revie-funded promo codes come out of Revie's commission only
**Date:** Nov 23, 2026
**Decision:** A promo code takes a percentage off what the client pays, as a customer-only negative line item. The coach is always paid on the full, undiscounted price (80%). The ceiling is 15% in code (below the 20% commission, because Stripe's fee also comes out of what Revie keeps). A use is reserved when the booking starts and counts against the caps; it is counted as paid when the booking is accepted, and released when payment expires, the booking is declined or expires, or the client is refunded in full. A late cancellation stays consumed. Each code allows 1 use per client unless set otherwise. One code per booking. Codes are created by script (`scripts/promo-codes.js`); there is no admin screen.
**Why:** A launch promo funded by Revie must never cost a coach anything, and must not be able to cost Revie more than it earns.
**Affects:** `server/api-util/lineItems.js`, `server/api/promo/`, the checkout page, the order breakdown, the client's "You're booked" email, Postgres (`promo_codes`, `promo_redemptions`). No Sharetribe Console or transaction-process change.

### DECISION: Late cancellations have their own state (release-4)
**Date:** Nov 5, 2026
**Decision:** A client cancellation inside 48 hours runs transition/late-cancel: the session leaves the calendar, the client is charged, the coach is paid by a time-triggered payout at booking end + 2 days, no review prompts or review emails are sent, and both sides get a late-cancellation email from Sharetribe. Console shows the late-cancelled state.
**Why:** On release-3 a late cancellation stayed Accepted, auto-completed and asked both sides to review a session that never happened.
**Affects:** transaction process release-4 (Dev and Test now, Live at cutover), cancel endpoint, webhook, Console email texts, BOOKING_PROCESS_ALIAS.

### DECISION: A coach cancellation always refunds the client
**Date:** Nov 5, 2026
**Decision:** If the coach cancels, at any time, the client gets a full refund. A cancellation without the client's cancel note is treated as the coach's. Only a client's own cancellation inside 48 hours is charged.
**Why:** Clients shouldn't pay for a session the coach called off. Treating an unattributed cancellation as the coach's errs in the client's favour.
**Affects:** webhook cancel handling, transaction metadata (cancelledBy), test script.

### DECISION: Which emails come from Sharetribe and which from Postmark
**Date:** Nov 5, 2026
**Decision:** Sharetribe sends: Accepted request (client, "You're booked"), Operator accepted request (coach, "You've got a session"), Operator declined request and Expired request (client, "That one didn't go through, and you haven't been charged"), cancellation emails to client and coach, late-cancellation emails to client and coach (release-4), Money paid, and review emails (not for late-cancelled sessions). Postmark sends reschedule and reminder emails only. Nylas Scheduler's own emails are off. Klaviyo is marketing only.
**Why:** Release-4 gives late cancellations a Sharetribe transition, so Sharetribe can email them; Postmark only fills what Sharetribe can't (reschedule times, reminders).
**Affects:** transaction process release-4, Console Email texts, server/email (Postmark).

### DECISION: Semantic colours
**Date:** Nov 4, 2026
**Decision:** Success uses Forest text. Warnings use an orange tag with a maroon label. Errors use #B8000A text, the only colour outside the brand palette, reserved for errors. All three clear 4.5:1 on cream.
**Why:** Sharetribe's stock red, green and amber failed contrast on cream (4.1, 4.3 and 1.7:1). Errors need to read as errors, and maroon is the body text colour.
**Affects:** revieTokens.css (--colorFail, --colorSuccess, --colorAttention), docs/brand.md.

### DECISION: Nylas production app is in the EU region
**Date:** Nov 4, 2026
**Decision:** Revie's production Nylas application is in the EU region (api.eu.nylas.com), on the Essentials plan, with Revie's own Google OAuth client and only the calendar.readonly and calendar.events scopes (no email or contacts). Dev moves from the US sandbox to this app; the hello@revie.love test calendar is reconnected, configurations are recreated, and the webhook destination is re-created on the EU app.
**Why:** Coach calendar data stays in the EU, matching the Frankfurt servers. The region is fixed per app and grants can't be migrated, so it had to be chosen before real coaches connect.
**Affects:** NYLAS_API_KEY, NYLAS_CLIENT_ID, NYLAS_API_BASE_URL (https://api.eu.nylas.com), NYLAS_WEBHOOK_SECRET on Render; Google Cloud redirect URI; Google verification scope list; docs/tech-constraints.md Nylas section.

### DECISION: Edit Dev's Console directly until cutover
**Date:** Oct 28, 2026
**Decision:** Until the Dec 14 cutover, Console changes for the new platform are made directly in Dev, and logged in docs/go-live-plan.md under "Dev-only Console changes". No Test → Dev copies. At cutover, the logged changes are applied to Test and Live together. Test stays a mirror of Live until then.
**Why:** Test must preview Live (old look, hosted frontend) while Dev carries the new brand; a Test → Dev copy would replace Dev's cream wordmark, turn off file attachments and change listing approval. Replaces the "change Test, then copy forward" house rule until cutover.
**Affects:** CLAUDE.md, docs/tech-constraints.md house rules, docs/go-live-plan.md cutover checklist.

### DECISION: Console texts hold only Revie's overrides
**Date:** Oct 28, 2026
**Decision:** Console marketplace and email texts keep only keys Revie deliberately changed; everything else comes from the repo's en.json. Wording changes go in the repo unless they must be editable without a deploy.
**Why:** Dev's Console held a copy of nearly every stock key, so repo wording changes silently never appeared.
**Affects:** Console marketplace texts and email texts (Dev now, Test and Live at cutover), src/translations/en.json.

### DECISION: Coach profile redesign starts now
**Date:** Oct 28, 2026
**Decision:** The coach profile (listing page) redesign starts the week of Oct 28, ahead of the Nov 10 phase-4 date. Browse follows, opening with a few recommended coaches and a "Help me choose" link before the full list. Until cutover, a hand-run "Help me choose" form on the Live search page and heyrevie.com routes clients to Regan for personal matches.
**Why:** Clients reach the search and coach pages and leave; the coach page doesn't give a full picture of the coach and the platform looks unfinished.
**Affects:** Phase 4 timing in docs/go-live-plan.md, design work, browse layout.

### DECISION: Calendar listings move to release-2 when booking is enabled
**Date:** Oct 28, 2026
**Decision:** enableListing writes publicData.transactionProcessAlias from a server setting (BOOKING_PROCESS_ALIAS) in the same update as the Nylas configuration id, and refuses to write it if the setting is missing. Listing types stay on release-1 everywhere. The server rejects a booking on a calendar listing with any alias other than the listing's own.
**Why:** Console can't pin a listing type to a process version. Tying the alias to calendar enablement keeps them in sync.
**Affects:** enableListing, transaction initiate check, Render env (Dev now, production at cutover).

### DECISION: Booking is instant, and the wording and invite say so
**Date:** Oct 28, 2026
**Decision:** The booking button says "Book a session", the confirmed state says "You're booked.", and a failed booking says "That one didn't go through, and you haven't been charged. Pick another time and we'll get you booked." No "request", "accepted" or "declined" wording for calendar sessions. Calendar events are titled "{session name} with {coach name}", include the client's name, a Revie link and an auto-created Google Meet link. Nylas's own cancel/reschedule links are hidden; all changes go through Revie.
**Why:** Bookings are confirmed instantly by the calendar. "Declined" made clients think the coach rejected them. Nylas's links bypassed our 48-hour rule and refunds.
**Affects:** Marketplace texts or translations, email templates, Nylas configuration.

### DECISION: Cancelling is confirmed before and after
**Date:** Oct 28, 2026
**Decision:** Clients confirm before cancelling, with the refund outcome stated (full refund over 48 hours, charged inside 48). After cancelling, the page says so clearly, and Reschedule and Cancel are hidden for cancelled, completed or declined sessions.
**Why:** In testing the cancel worked but gave no confirmation and left the buttons visible.
**Affects:** Transaction page session panel, cancel flow, translations.

### DECISION: Dev's Test Session listing runs release-2; listing types stay on release-1
**Date:** Oct 27, 2026
**Decision:** The Dev "Test Session" listing carries `publicData.transactionProcessAlias: default-booking/release-2` (no provider accept/decline; the server confirms or declines bookings). Release-2 is not pushed to Test or Live.
**Correction (same day):** this entry first said Dev's *listing type* points at release-2. That is not possible: Console's listing type only offers Sharetribe's default processes, not a specific version, so every environment's listing type stays on `default-booking/release-1`. A Test to Dev copy of listing types is therefore harmless again. What matters is the alias stored on each *listing*, which decides the process of every new transaction. How new listings get release-2 before the Dec 14 cutover is still to be decided (see the HANDOFF of Oct 27).
**Affects:** the Dev "Test Session" listing, new-listing creation, Live cutover (release-2 goes to Live at cutover).

### DECISION: Booking slots start every 30 minutes; no length filter
**Date:** Oct 27, 2026
**Decision:** Slots for every session length start on the hour and half hour. Each length gets its own Nylas configuration (publicData.nylasConfigurationIds keyed by length). The "Session Length" search filter is removed with the `length` field. The server rejects a booking whose price variant is missing, unknown, or doesn't match the booked length.
**Why:** Live has 45, 75 and 90 minute sessions; hourly starts waste time. With dozens of coaches, clients choose a coach, not a length.
**Affects:** scheduler.js, enableListing, availability endpoint, booking initiate, listing search config.

### DECISION: Session lengths use Sharetribe price variations
**Date:** Oct 26, 2026
**Decision:** A Signature Session can offer several lengths (30 to 120 minutes) using Sharetribe's built-in price variations, each with its own name, price and booking length. Our booking UI, Nylas availability endpoint, booking creation and working-hours check all use the chosen variation's length. The `length` listing field is dropped and not added to Live.
**Why:** Coaches sell 30 to 120 minute sessions; today every slot is 60 minutes. Price variations are built in and avoid duplicate listings per length.
**Affects:** Listing type config (Test → Dev and Live), custom booking UI, checkout, Nylas availability endpoint, booking creation, Live cutover.

### DECISION: Cancellation policy
**Date:** Oct 26, 2026
**Decision:** Clients can cancel free up to 48 hours before a session; after that the session is charged. No exceptions at launch. A deposit for exams or assessments a coach buys for the client is a post-launch item.
**Affects:** Client cancellation emails (Postmark), checkout copy, booking terms.

### DECISION: Support email is hello@heyrevie.com
**Date:** Oct 26, 2026
**Decision:** hello@heyrevie.com is the support address in every email footer and the reply-to on Postmark emails.
**Affects:** Sharetribe email templates, Postmark templates.

### DECISION: Booking failure after payment releases the hold
**Date:** Oct 26, 2026
**Decision:** The server owns create-booking after payment. It retries once; on a second failure it declines the transaction (releasing the card authorisation), logs to Sentry and emails Regan. A coach never sees an acceptable request for a session that isn't on their calendar.
**Why:** Today a failed booking leaves a "new booking request" the coach can accept by hand, charging the client for a session that doesn't exist.
**Affects:** CheckoutPageWithPayment.js, server booking route, transaction process (Dev).

### DECISION: Working hours are one schedule per coach
**Date:** Oct 26, 2026
**Decision:** Each coach has one working-hours schedule, stored on their user profile and edited with the template's plan form. Availability reads it from the listing author. Hours and notice period are enforced when slots are listed AND when a booking is created, checking both the start and end of the session.
**Why:** A coach has one calendar across all their sessions; one schedule is simpler to set and to explain. Booking-time checks close a gap where a crafted request could book outside hours.
**Affects:** Nylas availability endpoint, booking creation, coach onboarding.

### DECISION: Launch scope for Jan 1, 2027
**Date:** Oct 20, 2026
**Decision:** Launch with fully self-serve coach onboarding, Google Calendar only, 20% commission only, and a redesign of the booking path (browse, coach profile, checkout, confirmation). The matching quiz, Stripe Billing subscriptions, Outlook and the coach dashboard redesign come after launch.
**Why:** 10 weeks, one builder. Quiz and subscriptions aren't needed to take a booking.
**Affects:** `docs/go-live-plan.md`; quiz moves to Q1 2027.

### DECISION: Redesign the booking path only before launch
**Date:** Oct 20, 2026
**Decision:** Full redesign for browse, coach profile, checkout and confirmation, in that order after the Layer 2 consistency pass, starting with the coach profile. Every other screen gets brand tokens only.
**Affects:** Layer 3 scope in "Order of work for the platform" (Sept 2026).

### DECISION: Cut over Live on Dec 14, announce Jan 1
**Date:** Oct 20, 2026 (confirmed Oct 26)
**Decision:** Switch Live to this codebase on Dec 14, code freeze Dec 19, public announcement Jan 1.
**Why:** Two weeks of real bookings before launch, and a buffer before holiday support slowdowns.
**Affects:** Extend upgrade moves to ~Dec 1.

### DECISION: Body font is Bio Sans
**Date:** Oct 20, 2026
**Decision:** Bio Sans is the body font. Regan has added the files to the fonts folder. Inter is no longer a stand-in.
**Affects:** `--fontFamily` in `revieTokens.css`, `@font-face` rules, `public/index.html`

### DECISION: Colours follow the brand guidelines
**Date:** Oct 20, 2026
**Decision:** Maroon and lavender are the primary colours. Every text/background combination must be an approved pairing from `docs/brand.md`. Primary button: maroon ground, off-white label. Secondary: lavender ground, maroon label. Pink is hover/accent only. Orange is accent only.
**Why:** The guidelines are the source of truth. This replaces the lavender-primary / outlined-maroon setup currently in the code.
**Affects:** `--colorPrimaryButton*`, `--colorSecondaryButton*` in `revieTokens.css`

### DECISION: Use the real brand fonts
**Date:** Oct 20, 2026
**Decision:** TT Commons Pro (headlines), Bio Sans (body), Schibsted Grotesk (CTAs, all caps). We own or have permissions for all three. Replaces the September Hanken Grotesk / Inter substitutes.
**Affects:** `--fontFamilyHeadline` and `--fontFamily` in `revieTokens.css`; font loading; CSP if using Adobe Fonts.

### DECISION: Scope is the platform only
**Date:** Oct 20, 2026
**Decision:** Rebuild platform.heyrevie.com. heyrevie.com stays on Webflow.
**Go-live:** January 1, 2027.

### DECISION: Brand tokens live in one additive file
**Date:** Sept 2026
**Decision:** All brand values go in `src/styles/revieTokens.css`, imported after `marketplaceDefaults.css`. No hex values hardcoded in components.
**Why:** Upstream template merges stay clean; one place to change the brand.

### DECISION: Primary colors are maroon and lavender
**Date:** Sept 2026
**Decision:** Primary button maroon with off-white label; secondary lavender with maroon label; hover pink `#FF90C2`. Orange is an accent only.
**Why:** Brand guidelines; pink hover matches the live marketing site.

### DECISION: Radius and shadows
**Date:** Sept 2026
**Decision:** 8 / 12 / 20px radius plus pill; maroon-tinted shadows; warm grey ramp from `#EFEEED`.

### DECISION: Order of work for the platform
**Date:** Sept 2026
**Decision:** Layer 1 tokens → Layer 2 consistency pass (hardcoded radii and hex values across ~37 files) → Layer 3 screen-by-screen redesign, starting with the coach profile.

---

## Open questions
- **Matching quiz:** deferred to Q1 2027 (see Launch scope). What questions, how scoring works, where it runs.
- How does coach browse work, given Sharetribe indexes listings not users?
- Where do the existing 200+ quiz responses live, and can they inform the quiz design?
- When to upgrade to Extend ahead of Jan 1 (~Dec 1, ahead of the Dec 14 cutover)
