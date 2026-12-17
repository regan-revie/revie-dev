# Changelog

Newest entry first. One "## HANDOFF" entry is appended at the end of every
working session. Do not put secrets in this folder; it is synced to Claude.ai.

## HANDOFF — TEMPLATE (copy for each session)

**Date:** YYYY-MM-DD
**Branch:** branch-name

**What changed**
- 

**What's next**
- 

**Blocked / needs a decision**
- 

---

## HANDOFF — 2026-12-17 (runbook: listing audit, Test approval, timezone removal)

**Branch / PR:** `runbook-listing-checks`, docs only, against `main`.

**What changed**
- `docs/cutover-runbook.md`: T30 (both places) also lists every published Live listing with no price variants, to be fixed before cutover; T50 turns listing approval off on Test and T23 no longer needs an operator approval; new T58 (Wed Jan 20) removes the `timezone` field on Live, only if T27 shows the Zapier zap does not read it. D5 and batch B item 12 point at T58.
- `CLAUDE.md` and `docs/go-live-plan.md`: noted that Test's listing approval is off from Jan 6.

**What's next**
- Nothing run; T30, T50 and T58 are still to be done on their dates.

**Blocked / needs a decision**
- If T30 only runs on Jan 11 (Live refuses the early read), a listing with no variants cannot be fixed "before cutover"; the runbook says before the 10:20 coach email instead.

---

## HANDOFF — 2026-12-17 (Find a coach page, `/s`)

**Branch / PR:** `find-a-coach-redesign`, one PR against `main`.

**What changed**
1. **`/s` is the new Find a coach page** (`src/containers/FindACoachPage/`, design in `docs/design/find-a-coach/`): maroon band "Choose how you grow." with two questions that work alone and start empty ("What do you want to work on?" goal chips, **pick any** (changed from the canvas's "Pick one" on Dec 17), first chip "Not sure yet" shows everyone and clears the rest; "Who do you want in your corner?" lived-experience chips, pick any, a chip that would give no coach for the chosen goal is greyed and cannot be tapped); phone collapses both into labelled chartreuse buttons that open a sheet. Results headline per the canvas; **one card per coach** (capsule photo with her lived-experience tags on its edges, the client's picks first with a tick; name, title, trust line, first credential, "See {Name}'s profile →", a "Your best fit" panel with the session in the chosen goal that has the soonest free time, "From $X", "Next available", maroon "See times", and "N more sessions from {Name}"). Card colours rotate maroon, forest, periwinkle, lavender. "More filters" (available this week, language, where she is based, communication style, price) per the canvas. Coaches with nothing bookable are hidden; fewer than 3 results adds "Other coaches you might like". No keyword box. The filters live in the address, so a link can be shared.
2. **Credit budget: one listings query per view, plus one cached server call.** The page runs a single `listings.query` (all published sessions with authors and photos) and groups in the browser; chips cost nothing. "Next available" and the review score need data the listing does not carry, so `GET /api/find-a-coach/details` (`server/api/findACoach/details.js`) answers for the whole page at once from caches (Nylas free times 10 min, reviews 1 h, shared listings snapshot 10 min). **Credits (revised in follow-up 7): about 86,400 a month for reviews at 60 coaches plus 5 per page view**, not about 50,000. This goes beyond the brief's literal "one query" and is written up in `docs/decisions.md` and `docs/tech-constraints.md` (not added to the runbook's section 12 credit table).
3. Reused: `CoachPhoto`, the session topbar, `FooterContainer`, `reviewScore` (score only from 3 reviews), `profileRoute`/`sessionRoute` links, the price helper from `SessionCard`. New: `ChooserBand`, `FilterSheet`, `MoreFilters`, `CoachCard`.
5. **Follow-up (Dec 17), goals are pick-any:** `?goal=career,wlb` (an old `?goal=career` link still works); a coach shows if any session is in any picked goal, coaches covering more picked goals first, then experience matches, then list order; one goal reads with its own phrase, two or more "ready to help you grow."; "your best fit" is her soonest-free session in any picked goal; greyed chips are worked out against all picked goals together; on a phone the "Work on" button shows the goal or "{N} goals". "Find balance" is now "Balance work and life" ("balance work and life."). Decision in `docs/decisions.md`. **Cache warm-up:** a job refreshes the details cache every 8 minutes (`server/jobs/index.js`, off with the other jobs); added Sharetribe credits about 0 for listings (shares the loops' 2-minute query) plus 2 per coach per hour for reviews (about 28,800 a month for 20 coaches; Dev's private marketplace refuses the anonymous read, so no ratings are warmed there); Nylas 2 calls per bookable session per run (6 a run on Dev, 92 with 46 sessions). Numbers in `docs/tech-constraints.md`. **Order:** soonest free time is now the last sort key (after goals covered and experience matches; no free time last; then listing order), and the card list is held until the details call answers so cards never jump (see tech-constraints). Also: the money chip reads "Take control of my money" (headline "... ready to help you take control of your money."). The stored category id (`finance`) is unchanged.
6. **Follow-up (Dec 17), warm-up job:** the details cache is refreshed every 8 minutes by a background job (off with the other jobs). Numbers in `docs/tech-constraints.md`.
7. **Follow-up (Dec 17), every page of listings (Live has 81 sessions, the limit is 100 a request):** the page's query, the background loops' shared query and the details requests all read every page now, so no session is dropped past 100. Each extra page of 100 sessions costs 5 credits per page view plus 108,000 a month in the loops' 2-minute query. **For 60 coaches and 81 sessions: about 86,400 Sharetribe credits a month (reviews) plus 5 per page view, and 162 Nylas calls a run, 874,800 a month** (the warm-up runs all night). Reviews are not paged (a coach with over 100 provider reviews is scored on the newest 100). Details and levers in `docs/tech-constraints.md`.
4. The template's `SearchPage` is left in place and still serves `/s/:listingType`. Styleguide examples with made-up coaches: `/styleguide/c/FindACoachPage/CareerGrowthWithADHD/raw?bare=1` (also `FirstVisitNothingPicked`, `ExperienceHasNoMatch`, `FewerThanThreeCoaches`, `DatesStillLoadingState`).
- Tests: grouping by coach; best-fit choice (soonest date, unknown date last, cheaper, goal-only); greyed chips (per goal, selected chip never greyed); fewer-than-3 fallback and the "nobody has that" notice; filters in the address (read, write, mangled links, replaceState); first visit; trust line (3 reviews, 2, none, still loading); cards and tags; More filters; the duck (one query, no repeat per chip, refresh after 5 min, private marketplace); server details endpoint (11 tests).

**Could not match the canvas (and why)**
- **Photo shape:** `CoachPhoto` is the tilted sticker used on the profile, not the canvas's plain capsule, as the brief said to reuse it.
- **Lived-experience chips:** the canvas shows ten; I used the ten listing `identity` options that exist in Console (the canvas's "Mother" is Console's "Parent", Console's label wins). Options such as autistic, expat or person of colour do not exist as Console options so are not offered.
- **"Pick any" means any of the picks** (a coach with one of them shows; more matches sort first). Say if you want all-of.
- **Language and location options** are Console's real options, not the canvas's examples. **Price** is two overlaid range inputs.
- **Goal chips:** the labels are my client wording for the 11 Console categories ("Grow my career", "Find balance", ...); only career had canvas wording, so the **headline phrases for the other ten are mine** ("N coaches ready to help you ..."): please read them in `en.json` under `FindACoach.phrase.*`.
- **Goal chips are pick-any**, which departs from the canvas's "Pick one." (decision of Dec 17).
- **Phone chip sheets** are my design (the canvas shows the buttons and the More filters sheet but not the chip sheet).
- **"Next available" does not subtract times Sharetribe already holds**, so it can be slightly optimistic (see the decision).
- **"Available this week"** only applies once the dates have loaded; **first visit's "available this week"** falls back to a few coaches without that claim when no dates are known.
- **Not built:** the "Your next session" strip boards (`NextSession*`): they need a transactions query on a page meant to cost one call. Say if you want it, probably as its own task.
- If the marketplace ever has more than 100 sessions only the first 100 load (a warning is logged); add paging then.

**Dev test steps**
1. Open `/s` logged out and logged in on Dev: "Meet a few of our coaches available this week." with up to 4 coaches (or "Meet a few of our coaches." if no times are known).
2. Pick "Grow my career": headline "N coaches ready to help you grow your career."; one card per coach; "Your best fit" is her session in that goal with the earliest "Next available".
3. Pick a lived-experience chip: chips with no coach for that goal are greyed and cannot be tapped; picks show first on each card with a tick. Switch the goal: the greyed set changes.
4. Pick an experience nobody has for that goal (e.g. by link: `/s?goal=career&with=perimenopause`): the notice and the goal's coaches.
5. Pick a goal with one or two coaches: "Other coaches you might like" below with up to 3 others.
6. Open "More filters": set language/price, "Show N coaches"; the address changes (`/s?goal=career&language=english&min=60`); reload and open that link in a private window: same page.
7. Network tab on one visit with several chip clicks: **one** listings query and **one** `/api/find-a-coach/details` call, nothing on later chip taps.
8. Coach with fewer than 3 reviews: count only; none: "New to Revie"; 3 or more: the score. Resize to a phone (390): chartreuse buttons, sheets, cards.

**What's next**
- Regan: read the "could not match" list, especially the ten headline phrases and the any-of choice.
- Later: the "Your next session" strip; paging past 100 sessions; per-category landing text for search engines.

**Blocked / needs a decision**
- None.

## HANDOFF — 2026-12-17, second pass (rehearse on Test; Live work after the switch; builds scheduled)

**Branch / PR:** `cutover-reschedule` (PR 64, updated again). Docs only.

**What changed**
- Rehearsal moved from Live to the **Test** environment (T48 to T51): Sharetribe requires Hosting mode before a custom app can connect to Live. Everything that reads or writes Live data (backfills, promo codes, promo spike, the audit if it cannot read Live) moved to Jan 11 after the switch. Jan 11 re-ordered to keep the gap to minutes: Live values and the domain on Render first, then switch, CNAME, Marketplace URL, certificate wait, smoke test, then backfills, promo codes, jobs on. The gate stays 08:30 PT and judges the booking loop only.
- T1 (support ticket) dropped; T5 marked done (Nov 18). T17 (TTL 300) moved to Sun Jan 10.
- The six builds are scheduled (T52 to T57) using Dec 21 to 23 and Dec 28 to 31; T56 and T57 may slip past the cutover.
- The docs do not say whether the hosted site stops at once or whether Hosting mode can be reversed; both are recorded as assumptions.

**What's next**
- Dec 17: merge PR 64 (T3). Claude builds T10 and continues T52.

**Blocked / needs a decision**
- Rollback depends on Hosting mode being reversible, which is undocumented. Whether Render promotes a build that cannot read Live before the switch (T34) is unknown and could add 10 to 15 minutes to the gap.

---

## HANDOFF — 2026-12-17 (cutover moved to Mon Jan 11, 2027; announce Tue Jan 19)

**Branch / PR:** `cutover-reschedule` (PR 64, updated; main merged in, one conflict in `docs/decisions.md` resolved by keeping both entries). Docs only, no code.

**What changed**
- Every dated step in `docs/cutover-runbook.md` re-planned: cutover **Mon Jan 11, 2027** (06:00 to 11:00 PT, gate 08:30 PT), code freeze **Fri Jan 15**, soft launch Jan 11 to 18, announcement **Tue Jan 19**. Builds only on Dec 17 to 18 and Dec 28 to 31; production setup Jan 4 to 6; rehearsal Thu Jan 7; Live data, Console batch A and the cutover-commit check Fri Jan 8; no weekend or Christmas-week steps. The section 3 waiting table, section 12's "How we will know" dates and the "Regan is away" framing were rewritten.
- NEWYEAR15 on Live: `--expires "2027-02-28 00:00" --tz America/Los_Angeles`, no total cap, one per customer (T29). It expires at `2027-02-28T08:00:00.000Z`, so the last full day is Feb 27.
- `go-live-plan.md`, `CLAUDE.md`, `tech-constraints.md` and `decisions.md` carry the new dates; a new DECISION entry supersedes the Dec 21 one.

**What's next**
- Dec 17: merge PR 64 (T3), do T5 (Live privacy fix), Claude builds T10 (`render.prod.yaml`). Dec 18: Claude prepares the T11 step 1 `render.yaml` PR and leaves it open. Dec 28 to 31: T4, T30, the two coach emails drafted.
- **Do not merge the T11 step 1 PR before Jan 4**: it points Dev at the US Nylas URL on the next Blueprint sync, before Dev's US key is in place.

**Blocked / needs a decision**
- Live's public client id (for T4 and T30). Whether Christmas week really is off (assumed). Sharetribe's ticket answers (T1), which may be slow over the holidays.

---

## HANDOFF — 2026-12-01 (design fixes from review: footer, cards, root, cancelled states)

**Branch / PR:** `design-fixes-dec1`, one PR against `main`.

**What changed**
1. **Footer.** One maroon footer on every page except checkout (which keeps its one-line footer): the cream logo, Find a coach (`/s`), About, Blog, For coaches (heyrevie.com `/about`, `/blog`, `/coaches`) in Schibsted capitals, "Questions? hello@heyrevie.com", Instagram and LinkedIn round icons (`instagram.com/heyrevie_coaching`, `linkedin.com/company/heyreviecoaching`, as on heyrevie.com's footer), Terms, Privacy and "© 2026 Revie"; stacks on a phone. Tokens only. `FooterContainer` renders it, so every page that had the template footer has this one.
2. **Session cards:** no tilt on hover; the arrow still turns pink and a soft shadow lifts the card.
3. **Logo and root.** Every topbar logo (session topbar, template topbar, checkout bar, footer) goes to `/s`. `GET /` is a real redirect: visitors and clients to `/s`, coaches to `/listings` or to the setup step they have not finished. The landing page code and the five `biketribe-*` images are deleted (`configBranding.js` imports the `revie-*` ones).
4. **Client's booking page, cancelled states.** The refund box is now the canvas's maroon panel. The wording follows who cancelled: client "You cancelled this session. You've been refunded $X in full."; client inside 48 hours "You cancelled inside 48 hours, so it's charged in full. We've let {Coach} know."; coach (also the coach deleting the calendar event) "{Coach} had to cancel, so we've refunded you in full."; and a cancellation nothing records who made names nobody. The payment box shows what was paid (price, "Promo discount (CODE)", "Paid $X"), then "Refunded −$X", and no refund line for a late cancel, from the transaction's own line items and reversals (not `payinTotal`, which is 0 after a refund). The "Conversation and activity" list is removed.
- Tests: wording for each who-cancelled case, payment box with promo plus refund (and without a refund line when late), footer on a page and absent on checkout, the logo link in each topbar, the root redirect by user type (server and in-app), no tilt on the card.

**Needs your attention**
- **The wrong-person bug: I could not reproduce it from the code.** The server records `cancelledBy: client` when the cancel button was used and `provider` otherwise (`bookingSync.js`), and the old page read only `provider` as the coach, treating "nothing recorded" as the client. So "Regan had to cancel" on a client's cancel means that transaction really had `cancelledBy: provider` in its metadata. The page now reads who explicitly and names nobody when nothing is recorded; if it happens on a fresh Dev cancel, look at that transaction's metadata in Console (`cancelledBy`, `cancelRequestedBy`) and send me what it says. One way it can happen: the note `cancelRequestedBy` is cleared if Nylas answers the client's cancel with an error after having cancelled anyway, and the calendar deletion is then treated as the coach's.
- **The activity list had one thing nothing else shows: the reviews written.** I kept those as a small "Reviews" section (only when there are any) rather than lose them; the review prompt is the page's button and is unchanged. Say if you want it gone too.
- **The canvas's cancelled panel repeats "Session cancelled." as its title;** the hero already says it, so the panel leaves the title out.
- **"Setup checklist if not finished" has no page.** A coach with no calendar goes to the Calendar tab, then one with no payouts to Payments. Say if the checklist should be somewhere else.
- **`EditListingPage` (the session editor) still has no footer**, as before: a form flow. Everything else with the site layout has it.
- The route is still named `LandingPage` (about two dozen redirects use it as "home"); only its component changed.

**Dev test steps**
1. Logged out, open `platform.heyrevie.com/` (Dev: the Render URL): it lands on `/s`. Logged in as a client: `/s`. As a coach with calendar and payouts set: `/listings`; with no calendar: `/account/calendar`.
2. Click the logo on the session page, a coach profile and the checkout bar: each goes to `/s`.
3. Scroll to the bottom of a session page, a profile and Find a coach: the maroon footer with working links; on checkout, only the one-line footer. Resize to a phone.
4. Hover a session card on a coach profile: no tilt, the arrow turns pink, a soft shadow.
5. Book a session as a client, cancel it from the booking page more than 48 hours ahead: "You cancelled this session. You've been refunded $X in full.", the payment box "Paid" then "Refunded". Book another and have the coach delete the calendar event (wait the five minutes): "{Coach} had to cancel…". A session inside 48 hours cancelled by the client: "charged in full", no refund line.
6. Check the bottom of the booking page: no "Conversation and activity" list.

**What's next**
- Regan: read the "needs your attention" list; step 5 is the real test of the wrong-person report.

**Blocked / needs a decision**
- None.

---

## HANDOFF — 2026-12-01 (coach links use the public display name)

**Branch / PR:** `coach-slug-display-name`, one PR against `main` (follow-up to #59).

**What changed**
- A coach's link is now built from her **public display name**: "Dev" is `/coach/dev`, "Julia S." is `/coach/julia-s`. Lowercase, accents stripped, `-2`/`-3` on clashes. Only with no display name (or one with no usable letters) does it fall back to first name + last initial. Session links are unchanged.
- A coach whose slug differs from what her display name gives (for example `devika-b` with the display name "Dev") gets the new slug as current and the old one keeps redirecting. Changing the display name later does the same, and she can take an earlier one back. Her real first or last name changing does not move the link while she has a display name.
- Code: `coachSlugBase` now takes `{displayName, firstName, lastName}` (`server/api/slugs/slugify.js`), `ensureCoachSlug` and `syncCoachSlugs` pass `profile.displayName` in, and the backfill report shows `previousCoachSlug` on a rename. Nothing else changes: links across the app read the stored slug.
- Tests: the display-name rule (as written, accents, long names, fallbacks), clashes, a rename keeping the old slug redirecting and reserved, taking an old one back, and an existing first-name-and-initial coach moving over.
- Docs: `docs/decisions.md` (supersedes the first-name rule), `docs/tech-constraints.md`, `CLAUDE.md`.

**Render Shell commands, after the deploy, to move existing coaches over**
```
node scripts/coach-slugs-backfill.js --dry-run
```
Read it: a coach whose link will change shows `"coachChanged":true`, her new `coachSlug` and `previousCoachSlug`. Then:
```
node scripts/coach-slugs-backfill.js --apply
```
Without running it, the one-minute loop moves them over within a few minutes of the deploy anyway; the dry run is for seeing the list first.

**Dev test steps**
1. After the backfill, open a coach's profile: the address is her display name (for "Julia S." `/coach/julia-s`).
2. Open her old address (for example `/coach/julia-s-old-slug`, or her `/u/{id}`): it 301s to the new one.
3. In Account settings change the display name, save, wait a minute, reload the profile: the address is the new name; the previous address still redirects.
4. Change it back: the earlier address is current again.

**Not exercised:** the database side runs only on a deploy (no local Postgres); the rule and the rename are tested against the in-memory store the backfill dry run also uses.

**Blocked / needs a decision**
- None. Judgement call: a display name that is long is cut at 60 characters at a word boundary.

---

## HANDOFF — 2026-12-01 (cutover moved one week: Dec 21, announce Jan 8)

**Branch / PR:** `cutover-reschedule`, docs only. The code is a separate PR (`polling-credits`, T46).

**What changed**
- Every dated step in `docs/cutover-runbook.md` moved seven days, except Dec 1's: cutover **Mon Dec 21** (06:00 to 11:00 PT, gate 08:30 PT), code freeze **Sat Dec 26**, announcement **Fri Jan 8**, soft launch Dec 21 to Jan 7. Regan is away Dec 2 to 8, so nothing is owed then; her work is Dec 9 to 18 (heaviest Dec 14, 15, 16 and 18). Same dates updated in `go-live-plan.md`, `CLAUDE.md` and `tech-constraints.md` (the "edit Dev's Console directly until cutover" rule), and a DECISION entry added to `decisions.md`.
- D8 settled: Live takes 0 bookings a week, so existing sessions pausing is accepted (T8 removed). Page views unknown but small; the credit estimate keeps its 5,000-views guess.
- T46 (the polling change) is built and in its own PR; T45 now reads its proof on Dec 9 (Dev's usage for Dec 2 to 8 should show about 720 `listings/query` and 720 `transactions/query` calls a day, against 4,320 and 1,440 before).

**What's next**
- Regan, before leaving: merge the polling PR and this one (T3); T1 and T2 today.
- Claude: T4, T10, T11 step 1 once Regan is back, or earlier if a session is opened and Live's public client id is given.

**Blocked / needs a decision**
- NEWYEAR15 expires 1 Feb 2027, now 3.5 weeks after the announcement: choose before Dec 18 (T29). Christmas falls the week after the cutover; vendor support is thinner then.

---

## HANDOFF — 2026-12-01 (cutover runbook, revised: Pacific times, usage-based pricing, API credits)

**Branch / PR:** `cutover-runbook`, PR 60 (still docs only).

**What changed**
- `docs/cutover-runbook.md`: Dec 14 (section 5) rewritten in Pacific time, window 06:00 to 11:00 PT (14:00 to 19:00 UK), go/no-go gate 08:30 PT, with the exact Sharetribe switch (Console, Build, Advanced, Hosting mode, Custom code mode; then General, Domain, Marketplace URL) and the DNS change (CNAME `platform` from `proxy.mysharetribe.com` to Render). The Extend upgrade is gone (T6, T12, the Extend row, every "after Extend"); `go-live-plan.md` line 17 corrected to match.
- Decisions D1 to D9 recorded as answered (D8 pending booking numbers). D3 option A became task T11 (Dev back on the US Sandbox, six steps, Dec 7, including deleting Dev's destination and test grant from the EU app). D4: coaches write their own outcomes, no import script, wording in both coach emails. T29: NEWYEAR15 has no total cap.
- New section 12: API credit estimate from Sharetribe's credit table. The four polling loops cost about 864,000 of the 1,000,000 monthly credits (three of them run the same listings query every minute); the promo recheck adds 8,640 a month per paid use. New tasks T45 (read Dev and Live usage in Console, Dec 2), T46 (the polling PR, merged by Dec 8) and T47 (watch window on Dec 14).

**What's next**
- Regan: T1 (ticket, now without Extend), T2, T45 today and tomorrow; booking numbers for D8 by Dec 4.
- Claude: T46 (shared listings query every 2 minutes, sweeper every 2 minutes, promo recheck hourly), the `render.yaml` one-line change for D3 (T11 step 1), T4 once given Live's public client id.

**Blocked / needs a decision**
- D8. Sharetribe's answer on whether a process push needs Custom code mode (it would move T18 to Dec 14).

---

## HANDOFF — 2026-12-01 (cutover runbook: plan only, no code)

**Branch / PR:** `cutover-runbook`, one docs-only PR against `main`.

**What changed**
- New `docs/cutover-runbook.md`: a dated, owned checklist from Dec 1 to Dec 14 (who, where, how to check), the Dec 14 hour-by-hour order, smoke tests, rollback, the production environment variable names, and the Live Console change list sorted into "additive, Dec 11" and "visible, at the flip". One pointer line added to `docs/go-live-plan.md`. Nothing run, nothing in Console, Render, Nylas, Postmark or Sharetribe changed.

**Where the runbook departs from the brief (decisions D1 to D9 in it)**
- No Stripe webhook exists in our code, so there is none to register; Sharetribe handles Stripe's events.
- Live needs release-7 only, not 3 to 6 (D1).
- Dev and production share one Nylas application, so each would receive the other's booking webhooks (D3).
- Existing Live sessions stop being bookable on Dec 14 until each coach connects a calendar (D8).
- Production boots with `DISABLE_BACKGROUND_JOBS=true`, because the background loops would otherwise start writing to Live listings before any dry run is read.

**What's next**
- Regan: open the Sharetribe support ticket and the status checks (T1, T2) today; decide D1 to D9 by the dates in the runbook.
- Claude: T4 read-only Live config diff once given Live's public client id; T10 `render.prod.yaml`; D4's outcomes import script if chosen.

**Blocked / needs a decision**
- D3 (Nylas app sharing) by Dec 7, D4 and D8 by Dec 4.

---

## HANDOFF — 2026-12-01 (coach profile page redesign, readable links)

**Branch / PR:** `coach-profile`, one PR against `main` (after #58, merged).

**What changed (the effect first)**
1. **A coach's profile page is the approved design** (`docs/design/coach-profile/`, copied from the canvas): maroon hero (sticker photo, up to six floating lived-experience tags, "Hi, I'm **Maya.**", pronouns, her title, the review badge, first credential, location and languages, a one-line intro, "See Maya's sessions" and "Message Maya"), "Book a session with **Maya.**" with session cards, "What her clients **say.**", "Maya's **story.**" with "How she coaches", "Tools she uses" and "Quick facts", and the lavender "Ask her first" band. Clients keep the template's profile page. Phone and desktop both built.
2. **`SessionCard` is a shared component** (`src/components/SessionCard/`): maroon or forest, "SIGNATURE SESSION", a chip per length, title bold after the last comma, "YOU LEAVE WITH" + `outcome_1`, "from $60" or the exact price, "Next: Sat 5 Dec", the round arrow, tilt and pink arrow on hover. Find a coach can reuse it as it is.
3. **Readable links.** `/coach/maya-r` and `/coach/maya-r/get-clear-on-your-next-career-move`, rendered server-side with the right title and canonical URL. Slugs in Postgres (`coach_slugs`, `session_slugs`), made when a coach publishes her first session (on publish, on saving her profile, by the one-minute loop, and by a backfill script). Old `/u/{id}` and `/l/{slug}/{id}` links 301 to them; a rename makes a new slug and the old ones keep redirecting forever; coaches cannot edit slugs. Links across the app now use them (cards, search, session page, checkout, booking page, My sessions, map, avatar).
4. **Copy links:** "Copy your link" on her own profile, "Copy session link" on each published session in My sessions (each appears once the server has made the slug).
5. **Photos:** the grey avatars in the inbox, on reviews and in the profile form preview are now the sticker with initials (`PersonPhoto`).

**Render Shell (after this deploys).** Coaches who already have a published session get their slugs from the loop within a minute of the deploy, but run the backfill so you can read what it will do first:
```bash
node scripts/coach-slugs-backfill.js --dry-run
```
It prints one line per coach (`userId`, `coachSlug`, the sessions' slugs) and totals; clashes read `maya-r-2`. If it looks right:
```bash
node scripts/coach-slugs-backfill.js --apply
```
Safe to run again (it skips what is done). It needs `DATABASE_URL` and the Integration API credentials, both already on the service. Nothing to change in Console, Postmark or the transaction process.

**What I could not match or did differently (judgement calls in bold)**
- **"+N more" tags:** the design shows six places and no overflow; a coach with more than six lived-experience answers shows the first six and the rest are not on the page.
- **LinkedIn and Instagram buttons:** there is one `sociallink` field, so one round button (its icon chosen by the address). The design shows both.
- **"Usually replies within a day"** is not on the page (the canvas note says to cut it without real data).
- **Message needs a session to hang on** (the marketplace's message is a transaction on a listing). The Message buttons and the "Ask her first" band use her first bookable session, else any published one; with **no published session at all they are not shown** (you asked only for the sessions section and its button to hide). They are not shown on her own profile either.
- **Review cards name the session** from the review's `listing`. I could not check the API accepts `include: listing` on reviews from here; if it refuses, the query falls back to the old one and cards show only the month. Worth a look on Dev.
- **Sitemap** still lists `/l/{id}` (which now redirects). **Emails** link only to the booking page, never a profile or session, so there was nothing to change. The coach's own edit links keep the old addresses.
- **Inbox avatar** is no longer a link to the person's profile.
- **Local development has no Postgres**, so readable pages and redirects cannot be opened locally; the screenshots are from the styleguide examples. The SSR path (`server/dataLoader.js`) is tested with a fake store but **not exercised end to end until it is on Dev**.
- The `Page` title is "{Name}, coach | {marketplace}"; change `CoachProfile.schemaTitle` if you prefer another.

**Screenshots** (styleguide, sample data; reference only, not committed; sent with this report): desktop with reviews and a photo, desktop new coach (no reviews), phone, and no bookable session (`/styleguide/c/CoachProfile/<example>/raw?bare=1`: `WithReviewsAndPhoto`, `NewCoachNoReviews`, `OneReviewNoScore`, `NoBookableSessions`, `OwnProfileCopyLink`).

**Tests:** slug making (accents, `ß`/`ø`, clashes, fallbacks), ensure/rename (old slug kept, comes back, never given away), sync (copies, no-op second time, dry run plans clashes), redirects (old links, renamed, working pages left alone, query string kept, database down), resolve endpoints, the server loading step, the route components (not found, loading, params), the profile page (sections hidden with no reviews and with no bookable sessions, score only from three reviews, only clients' reviews, hero tags capped at six, pronouns, own profile), `SessionCard` (price rule, chips, links), `slugLinks`. `yarn format-ci` clean; client 1692 and server 1210 tests pass. The Inbox snapshots were updated (120): only the avatar markup changed.

**Dev test steps**
1. After the deploy and the backfill, open a coach's profile from Find a coach: the address should read `/coach/{name}-{initial}`. Open her old `/u/{id}` address: it should land on the new one.
2. Open one of her session cards: `/coach/{name}-{initial}/{title-words}`; the old `/l/...` address redirects to it. View the page source: the `<title>` and the canonical link carry the new address.
3. As a coach, change your name on the profile page, wait a minute, open the new address (works) and the old (redirects). Change a session's title: same.
4. A coach with no session yet: her profile at `/u/{id}` still works (no slug until she publishes).
5. Profile page, desktop and phone: tags round the photo, badge ("New to Revie" with no reviews), cards, "Next:" date, "Ask her first" opens the message box (signed in), signed out sends you to sign up. With one or two reviews no average anywhere; with three the average shows.
6. Your own profile: "Copy your link" copies the full address. My sessions: "Copy session link" under a published session.
7. Inbox, a review, and the profile photo preview in "Edit your profile" show the sticker with initials where there is no photo.

---

## HANDOFF — 2026-11-30 (booking panel sticky behaviour, after PR #57)

**Branch / PR:** `panel-sticky`, one PR against `main`.

**What was wrong.** The template's topbar wrapper is `position: sticky; top: 0`, so the Revie topbar (130px tall on desktop) stays on screen as you scroll. The booking panel stuck at `top: 24px`, so once the page scrolled, its first 106px ("Book with {name}" and step 1) sat under the topbar. Measured on the page as built, before: topbar bottom 130px, panel top 24px.

**What changed**
1. **One variable for the topbar's height:** `--sessionTopbarHeight` in `src/styles/revieTokens.css` (80px on a phone, 130px from 1024px up). `SessionTopbar`'s bar takes its `height` from it (and no longer wraps on a desktop), so the bar cannot grow past what the panel assumes. The sticky offset and the panel's height both read it; nothing repeats the number.
2. **Sticky offset = topbar height + 24px:** `.bookColumn` sets `--bookingPanelTop` and sticks there (154px at desktop).
3. **Panel max-height = window less that offset less 24px** (less the 2px border): `100vh - var(--bookingPanelTop) - 24px - 2px`. The inner wrapper from #57 scrolls only if the content is taller.
4. **Rests above the footer:** the panel sticks inside the page's grid row, which already runs from the hero to the end of "Good to know" (the footer is outside it); `margin-bottom: 24px` keeps it 24px clear of the footer.
5. **New styleguide example** `/styleguide/c/SessionPage/FullPageSticky/raw?bare=1`: the layout the listing route builds (sticky topbar, the real stubbed booking panel, a footer). The panel's fixture data moved to `RevieBookingPanel.fixture.js` so both examples share it.

**Measured, scrolling top to bottom in steps of 150px, with Chrome's classic always-visible scrollbars forced on** (`--disable-features=OverlayScrollbar`):
| Window | Panel top while stuck | Panel bottom while stuck | Card height | Inner scrolls | Rests above footer |
|---|---|---|---|---|---|
| 1440x900 | 154px (topbar ends 130) | 876px (window 900) | 722px | yes, 1091 > 720 | 24px above |
| 1280x720 | 154px | 696px (window 720) | 542px | yes, 1091 > 540 | 24px above |
| 1024x700 | 154px | 676px | 522px | yes | 24px above |
Before (main), 1440x900, middle: panel top 24px, topbar bottom 130px, so 106px under the topbar. Whenever the footer was off-screen, the gap between the topbar and the panel's top was exactly 24px at every step and its bottom never lower than 24px above the window's edge. No horizontal scroll inside the panel (scroll width = client width).

**Screenshots** (reference only, not committed; sent with this report): before at 1440x900 middle; after at the top, middle (over "You'll walk away with") and bottom at 1440x900 and 1280x720.

**Two things it cannot do (judgement calls).**
- **At the very top of the page** the panel sits 56px below the topbar (the approved design's `margin-top`), so at 900px or lower its bottom hangs 8px below the fold until the first scroll. Setting that margin to 24px would fix it but moves the panel off the design's alignment with the hero.
- **In the last stretch,** as the footer scrolls into view, the panel rides up with the end of the content column (that is "resting above the footer"). With a 260px footer at 900px high its top goes under the topbar again (-106px). A taller footer makes this worse. Avoiding it would mean the panel shrinking or leaving early, which I have not done.

**Tests:** new `stickyBookingPanel.test.js` (the variable defined once, the bar's height from it, the sticky offset, margin-bottom, the card's max-height); `RevieBookingPanel.test.js` max-height rule updated. `yarn format-ci` clean; client 1646 and server 1148 tests pass.

**Console / Render steps:** none.

**Dev test steps:** open a session page on Dev at desktop width (Chrome, "Show scroll bars: Always"). Scroll slowly down: "Book with {name}" and step 1 stay fully visible just under the maroon topbar the whole way, with a gap of about 24px. Open "More dates": the panel scrolls inside itself, no scrollbar, fade at the bottom. Scroll to the very bottom: the panel stops above the footer and never covers it. Try a short window (about 700px high) and a window 1024px wide.

---

## HANDOFF — 2026-11-27 (booking panel scroll, second pass, after PR #56)

**Branch / PR:** `panel-scroll-fix`, one PR against `main`.

**What was wrong (on a Mac with scrollbars always shown).** In #56 the card's padding stayed on the card while the inner wrapper scrolled with a visible thin scrollbar. An always-visible scrollbar takes room from the content, and anything slightly too wide (the timezone line, which I had made `nowrap`) then made the wrapper scroll sideways, cutting off the left edge and adding a horizontal scrollbar. I did not catch it because my screenshots ran with scrollbars hidden. **This time every screenshot is taken with Chrome's classic scrollbars forced on** (`--disable-features=OverlayScrollbar`, 1440x900; the styleguide page's own grey bar shows at the right of the screenshots, which is how you can tell), and the panel's scroll width is measured.

**What changed** (`BookingPanelParts.js` and `.module.css`, `NylasBookingForm`)
1. **No sideways scroll possible:** the card has no padding of its own; the 28px padding is the wrapper's. `box-sizing: border-box` on the wrapper and everything inside, `min-width: 0; max-width: 100%` on its children, `overflow-x: hidden`. Measured with classic scrollbars: scroll width = client width (398 = 398), scrollLeft 0, nothing outside the wrapper's edges.
2. **The scrollbar is gone, the scrolling stays:** `scrollbar-width: none` and `::-webkit-scrollbar { display: none }` on the wrapper (from 1024px up, and only when the content is taller than the window).
3. **A soft fade along the bottom edge only while there is more below** (cream gradient, 56px, `aria-hidden`, not clickable); it goes when you reach the bottom and comes back on scrolling up, and it follows content changes (opening "More dates", picking a time).
4. **The timezone line** is one flex line: the sentence shortens with an ellipsis if a zone name is very long, "· Change" is always shown, and the line can no longer push the panel wider.

**Screenshots** (1440x900, classic scrollbars, `/styleguide/c/RevieBookingPanel/BookingPanelAndPhoneBar/raw`, sent with this report): before (#56's code), after at the top of the panel (fade visible), after scrolled to the bottom (no fade, Book and "Message Maya" fully visible). I could **not** reproduce the left clipping on this machine with #56's code (the sample zone, "Los Angeles", fits); the panel measured clean both before and after, so this fix removes the causes rather than a cut I saw. If it still shows on your Mac, send a screenshot and your zone.

**Tests:** `yarn format-ci` clean; client 1640 and server 1148 tests pass. New: the card's CSS rules (padding, border-box, max-width, overflow-x, hidden scrollbar), the fade (shows with more below, goes at the bottom, comes back, decoration only), the timezone line's parts.

**Console / Render steps:** none.

**Dev test steps:** on a Mac with Show scroll bars: Always (System Settings, Appearance), open a session page at desktop width in Chrome, open "More dates" and pick a time. The panel scrolls with the trackpad or wheel with no scrollbar, nothing is cut at the left edge, there is no horizontal scrollbar, the fade shows along the bottom while there is more and disappears at the bottom. Change the zone to a long one ("America/Argentina/Buenos_Aires") and see the line stays on one line with "Change" intact.

---

## HANDOFF — 2026-11-26 (review fixes for the session page and checkout, PRs #52 to #54)

**Branch / PR:** `review-fixes`, one PR against `main`. The "Message {coach}" pop-up is not in it (waiting for a design). Rebased on `main` after the booking confirmation PR (#55) merged; the only conflicts were the two docs files, resolved by keeping both sides.

**Before/after screenshots** (from the styleguide, sample data; reference only, not committed; sent with this report): account menu open over the panel (`/styleguide/c/SessionPage/AccountMenuOpen`), the panel scrolling (`/styleguide/c/RevieBookingPanel/BookingPanelAndPhoneBar/raw`, "More dates" open, short window), the checkout capsule with no photo (`/styleguide/c/CheckoutPage/CheckoutNoPhoto`), a session 30 hours out in checkout (`CheckoutInside48`) and in the panel (`BookingPanelTimesSoon/raw`, pick a time tomorrow). Headless Chrome hides scrollbars, so the panel shots show the corners and the inner scroll, not the bar itself.

**What changed**
1. **Account menu.** Minimum width 240px (the shared `Menu` sets an inline `min-width` of the button's own width, which beat the old class and squeezed the card until "Account and payments" wrapped; now `!important` with a comment), `white-space: nowrap` on every label, `contentPosition="left"` so the card opens leftwards with its right edge on the account button's right edge (avatar and chevron), and the topbar's root raised to `--zIndexPopup` so it is above the sticky booking panel. Before: three-line labels, panel drawn over the menu's corner. After: one line each, menu on top.
2. **Booking panel scroll.** The card no longer scrolls: it is `overflow: hidden` with its rounded corners, and an inner wrapper (`.cardInner`) scrolls (`max-height` = window less 48px less the card's padding and border) with a thin scrollbar and a transparent track, only when the content is taller. No more grey bar on the right edge, white sliver or cut corners. The "setup" and "not taking bookings" cards keep their gap through `--cardGap`.
3. **Timezone line.** "Times in your timezone ({zone}) · Change" is `white-space: nowrap`, so "Change" is never alone. **I could not reproduce the wrap at the panel's normal width with "Los Angeles"** (the styleguide fits on one line); the rule now guarantees it for any zone and the phone sheet. If it still wraps on your device, tell me the width.
4. **Checkout capsule.** The summary already used the same `CoachPhoto` as the hero, and measured in the browser its geometry matched (pill, -3deg, chartreuse behind, initials 30% of the width and centred), but at 58px wide it read as a small blob with tiny initials. It is now 76px wide (the capsule's own proportions, as in the hero), initials 23px. If you meant something else by "lumpy" (a real photo, a particular device), send me a screenshot.
5. **Sessions less than 48 hours away.** One helper per side (`src/util/freeCancellationWindow.js`, `isInsideFreeWindow` in `server/api/nylas/scheduler.js`), held to the same answers by `server/api/nylas/freeWindow.test.js` (boundary included). Checkout: the orange "!" box replaces the free-until box, and the terms line says only "You pay now." (**not in your list:** it said "cancel up to 48 hours before for a full refund", untrue here). Panel: the new line once a time inside 48 hours is picked ("Free to cancel up to 48 hours before." until then). Email: see below.

**The email.** The booked email already left out "Free to cancel or move until" for a session inside 48 hours and showed "This session is less than 48 hours away, so it can't be moved. If you cancel now, you'll be charged in full." It now shows the checkout's sentence instead (plain text, no bold), with the coach's first name, in "You're booked" and in the reschedule confirmation. **The 60-hour reminder never sends for these:** it is not queued under 60 hours and the sender re-checks before sending; new test at 30 and 47 hours. The 24-hour reminder keeps its own wording (it always describes an inside-48 session).

**Render Shell (two Postmark templates changed).** After the deploy, in Render Shell, check first:
```
node scripts/postmark-create-templates.js --dry-run --only booking-confirmed-client
node scripts/postmark-create-templates.js --dry-run --only session-rescheduled-client
```
then, if both dry runs pass (a dry run only validates the template with Postmark and changes nothing):
```
node scripts/postmark-create-templates.js --overwrite --only booking-confirmed-client
node scripts/postmark-create-templates.js --overwrite --only session-rescheduled-client
```
(`--overwrite` replaces what is in Postmark with the code's wording; if you have edited either in Postmark's editor those edits are replaced, so look first. Sending stays governed by `POSTMARK_SENDING_ENABLED`.) Until you run them, the old (also correct) inside-48 sentence keeps going out, and the new `freeWindowClosedText` value is simply unused.

**Not verified:** a real session booked inside 48 hours on Dev, the Postmark rendering of the new sentence (the unit tests render the templates with Postmark's scoping rules), Safari's scrollbar styling.

**Tests:** `yarn format-ci` clean; client and server suites pass. New: panel line at 30 vs 72 hours (and the timezone rule), checkout box at 30 vs 72 hours and exactly 48, the menu and card CSS rules, the helper and its server twin at every offset, the email at 30 vs 72 hours, the 60-hour reminder at 30 and 47 hours.

**Console / Render steps:** only the two Postmark commands above. No environment variable, process or Console change.

**Dev test steps**
1. Signed in on a session page at desktop width, open the account menu: one line per item, the right edge under the avatar's button, drawn over the booking panel.
2. Open "More dates" in the booking panel in a short window (or zoom the browser to 150%): the panel scrolls inside, with no bar on its edge and its corners intact; with the window tall enough nothing scrolls.
3. Look at the line "Times in your timezone (…) · Change" at panel width and in the phone sheet: it stays on one line.
4. Start a checkout for a coach with no photo and with one: the capsule matches the session page's.
5. Book a session less than 48 hours away: pick a time tomorrow, the panel says "Less than 48 hours away: can't be moved or cancelled for a refund."; checkout shows the orange box and "You pay now."; the "You're booked" email carries the same sentence and no free-until time; no 60-hour reminder is ever sent for it.
6. Book one 3 days away: the free line in the panel, the periwinkle box with the free-until time at checkout, the free-until sentence in the email.

---

## HANDOFF — 2026-11-25 (booking confirmation: the client's booking page redesign, and the `prep_link` field)

**Branch / PR:** `booking-confirmation`, one PR against `main`. Design: `docs/design/booking-confirmation/` (the canvas "Revie booking confirmation — desktop & phone", copied as given; the hero is its option B, the date between the two photos, which Main and Phone also use).

**Finding to know first: "Join on Google Meet" and "Add to calendar" were not on the page.** They existed only in the "You're booked" email (`meetLinkFor`, `calendarUrlFor` in `server/api/nylas/sessionEmails.js`). To put them on the page, `GET /api/nylas/booking-status` now also returns `meetLink` and `calendarUrl` when asked (`?links=1`, the card's first load only, so the reschedule polling does not ask Nylas every few seconds). Found the same way as for the email, caller already proven to be a party to the transaction, either can be empty (then no button), neither can fail the response. Tested.

**What was built** (a client's page for a calendar-booked session; a coach's page, inquiries and other processes keep the template's page)
1. **Hero:** maroon, the coach's sticker photo (chartreuse capsule) and the client's own capsule (her photo, or initials on lavender; periwinkle behind), name pills ("Maya", "You"), dashed lines to the chartreuse date card ("Thu · Dec", "3", "10:00 AM PT"), "You're **booked.**" or "Session **cancelled.**", and the session title with "with MAYA R." in capitals. `CoachPhoto` gained `tone="periwinkle"` and takes its tilt from CSS variables.
2. **"Your session" card** (periwinkle, forest text; `ManageCalendarBooking`): "Thu, Dec 3 · 10:00–11:00 AM PT" (two lines on a phone), "60-minute video call", "Join on Google Meet", "Add to calendar" and its help line, "Free to cancel or move until {date}" with Reschedule and Cancel. Reschedule: day strip and time buttons in a cream panel, then the forest "Move your **session?**" panel (old time struck through, new in chartreuse, "Confirm new time", "Pick a different time"), then "Moved. We've emailed you both and updated your calendars." Cancel: maroon "Cancel this **session?**" panel ("You'll get a full refund of $X", "Yes, cancel it", "Keep my session"). Inside 48 hours: the orange "!" box, no Reschedule, cancelling charged in full as before. **All the logic is the existing logic** (48-hour rule, 24-hour notice, confirm step and its click guard, one request at a time, polling for the new time, the coach-is-cancelling states, refund rules); the tests were rewritten for the new structure and still cover it.
3. **"What happens next."** three numbered steps; step 2 shows `pre_work` as plain text plus, with a prep link, the outlined "Open your prep questionnaire" button; with neither it is left out and the numbers close up.
4. **Right column:** the maroon "Message Maya" card (latest two messages, three lines each, "See the whole conversation in your inbox", a send box that uses the page's own sender) and the payment box (session price, "Promo discount (CODE)", total paid). No receipt link.
5. **Other states:** "Confirming your **session…**" (right after paying), "Uh-oh! That one **didn't go through.**" (not charged, "Pick another time"; also payment expired), cancelled by the client with a refund, cancelled by the client late (charged, "We've let Maya know."), cancelled by the coach (full refund, "Book another time"). Who cancelled comes from `metadata.cancelledBy`, which the server already writes. The tab reads "Your booking with Maya | Revie", and the topbar is the session page's.
6. **`prep_link`:** a new optional listing field in the session editor's Details tab: label "Prep link (optional)", help "A link to your own prep questionnaire, e.g. Typeform or Google Form.", checked as a web link (`javascript:` and the like are refused, `forms.gle/x` gets https:// added when shown). Nothing shows in the editor until the field exists in Console.

**The Console step for Dev (`prep_link`)** — Console, Dev environment, the Listings section's listing fields (the same place `pre_work` and `outcome_1` live): add a field with key **`prep_link`** (exactly), type **short text**, label **"Prep link (optional)"**, public data, **not required**, listing type Signature Session, **not a search filter, not shown as a detail on the listing page**. Nothing else: the help line and the link check are in code. (Console's exact menu names were not checked from here; there is no URL field type, which is why it is short text.) Test and Live at cutover: logged in `docs/go-live-plan.md`.

**Anything I couldn't match**
- **"Visa ending 4242" is not built.** The transaction carries no card details (no brand, no last four), so the payment box has no card line. The canvas's own note also says to cut "Usually replies within a day" if it cannot be measured; nothing measures it, so it is not there.
- **The conversation:** the design replaces the thread with the latest two messages and "See the whole conversation in your inbox", but the inbox list shows no messages. So the full conversation and the activity list (moves, late cancellations, review prompts) are kept at the bottom of the page under "Conversation and activity". Say if you would rather lose them.
- **A finished session** has no design in the canvas. It gets the same hero with the existing wording "Your booking was completed.", no card, no next steps, and the review button where it was.
- **The picker** is the booking panel's day strip and time buttons (with "More dates"), not the five fixed days of the canvas: a coach has weeks of availability. `NylasSlotPicker` is no longer used by this page.
- **Subtitle:** the canvas shows a short sample title; the real title is shown in full, with a trailing full stop dropped.
- **Cancelled states:** the canvas shows them twice (the Main board's bordered section with "Book Maya again" and "Find a coach", and the States board's maroon cards). The build follows Main's layout with the States board's wording.
- **A coach cancelling inside 48 hours** used to be able to read "charged" on the card (it judged by when the cancellation happened); the page now judges by who cancelled, so it says refunded in full.
- **Not verified:** a real booking on Dev (a signed-in client, a real calendar), the real Meet link arriving from Nylas, the styleguide examples only show sample data, Safari.

**Tests:** `yarn format-ci` clean; 1614 client tests and 1131 server tests pass. New: `BookingConfirmation.test.js` (every state, the prep step hidden with neither field, messages, payment, wording), `bookingState.test.js`, `bookingFormat.test.js`, `prepLink.test.js`, `PrepLinkField.test.js`, links in `bookingStatusEndpoint.test.js`, the day-strip and join/calendar cases in `ManageCalendarBooking.test.js`, and the page-level cases in `TransactionPage.reschedule.test.js`.

**Console / Render steps:** only the `prep_link` field above (Dev). No process, environment variable or deploy step; the server change is backward-compatible (`links` is opt-in).

**Dev test steps** (a client with a calendar-booked session, a coach with the calendar connected)
1. **Book:** book and pay as a client. You land on "Confirming your session…", then within seconds "You're booked." with your photo or initials beside the coach's, the date card, the session card with Join on Google Meet (opens the Meet) and Add to calendar (downloads a calendar file), and "What happens next.". The tab reads "Your booking with {Coach} | Revie". Times are in your own timezone, written like "10:00–11:00 AM PT".
2. **Prep:** with `pre_work` and a `prep_link` on the session (after the Console step), step 2 shows the text and the button; remove both and the step disappears and the others renumber.
3. **Reschedule:** Reschedule, pick a day and time, "Move your session?" shows the old time struck through and the new one; "Pick a different time" returns to the picker on the same day; "Confirm new time" shows "Moved. ..." and the new time in the hero and the card. Check the coach's calendar and the emails.
4. **Cancel (early):** Cancel, "You'll get a full refund of $X", "Yes, cancel it": the heading becomes "Session cancelled.", the refund section appears, the event leaves the coach's calendar, the refund shows in Stripe.
5. **Late cancel view:** on a session less than 48 hours away: the orange box says it cannot be moved, only Cancel is offered ("Cancel and pay in full"); after cancelling the page says you were charged and "We've let {Coach} know."
6. **Coach cancels:** cancel as the coach (or delete the event): the client's page says the coach cancelled and the refund is in full.
7. **Messages:** the card shows the latest two messages and your checkout note first; send one from the box and see it in the coach's inbox; "Conversation and activity" at the bottom still lists everything.
8. **Phone width:** the hero shrinks, the time is on two lines, and everything stacks in the canvas's order.

---

## HANDOFF — 2026-11-25 (checkout redesign, and `clients_love` required for coaches)

**Branch / PR:** `checkout-redesign`, one PR against `main`. Design: `docs/design/checkout/` (the canvas "Revie checkout — desktop & phone", copied as given; the sign-up, log-in and banner boards on the same canvas are a separate proposal and were **not built**).

**Checked before building (your two questions)**
- **(a) The note to the coach: true.** The box existed (the template's initial message). It is saved on the booking as `protectedData.customerDefaultMessage` and shown to the coach on her booking page under "Additional information" (`TransactionFields`, rendered for both people). **Two things to know:** it is not emailed to the coach and it is not a chat message, so "She'll see it before your session" is true once she opens the booking; and "keep chatting in your inbox" is true (the booking page has the message form). If you want her emailed the note, that is a Sharetribe email template change, not built.
- **(b) The client pays exactly the listed price: true on Dev.** `transactions/commission.json` on Dev holds only a 20% provider commission and no customer commission (read from the Asset Delivery API, nothing printed), so the client's total is the session price (less a promo, which is customer-only). **Not checked: Live.** Live's commission asset lives in Console and is out of reach of Claude's read-only Dev token; look at Console > Build > Transactions > Commission on Live before cutover. The page also only says "No booking fees" when the transaction has no customer-commission line, so it cannot say it falsely.

**What was built**
1. **The page** (`CheckoutPageWithPayment.js`, `RevieCheckout/`): slim maroon bar with the Revie avatar and "Secure checkout" with a lock (no navigation), one-line footer with hello@heyrevie.com (and the canvas's "Minted Mojito LLC © year" line), "Back to the session", "Complete your **booking.**". Left: 1 "Anything Maya should know? Optional" with the box directly under it (hidden label for screen readers) and "She'll/He'll/They'll see it...", 2 "Payment" (Stripe card, name on card, the Stripe note), the maroon Book button, the terms (link to `/terms-of-service`, new tab). Right: the sticky maroon summary (coach sticker photo via `CoachPhoto`, title bold after the last comma, "with Maya R." linking to her profile, date and time, "Find a new time", "In your timezone (London)", length and Google Meet, price, promo, Total, "No booking fees", the periwinkle cancellation box). Phone: stacked, summary first, a fixed "Book a session · total" bar.
2. **Real data in the summary:** the transaction's own line items (session, promo discount, total), the booking's start and end, the coach's name, photo and pronouns, the chosen length.
3. **Promo code moved into the summary** with all its logic and messages unchanged; "Promo discount (CODE) · Remove  −$16.50" once applied, and the total and the Book button update.
4. **"Find a new time"** returns to the session page keeping the length and the day (`?bookableOption=...&day=...&orderOpen=true`). The session page did not read a day before: `OrderPanel` now reads `day` and `NylasBookingForm`/`NylasSlotSteps` open on it (tested, including a day with no times).
5. **Errors** (`ErrorNote`): error red, bold, with an icon. A declined card, any other card problem and no connection at the first step all say "You haven't been charged". Reworded about twenty messages so no "order", "request" or "listing" shows on the page; a test fails if one comes back.
6. **`clients_love` is required for coaches**, like `coach_title`, and counts toward "Finish your profile" (`COACH_REQUIRED_PROFILE_KEYS`), for coaches only. Console's `required` stays off, as with `coach_title`; docs updated (`onboarding-fields.md`, `go-live-plan.md`, `tech-constraints.md`).
7. **Styleguide examples** to look at it without an account or a card: `/styleguide/c/CheckoutPage/Checkout`, `CheckoutWithPromo`, `CheckoutCardDeclined`, `CheckoutNoConnection` (`?bare=1` hides the styleguide frame).

**Billing address: dropped.** Stripe's card field collects the postal code itself and `getBillingDetails` already sent an address only when a street and a postal code were both there, so nothing downstream needed it. Name on card stays. Not something I could check from here: any Radar rule in your Stripe Dashboard that requires an address match.

**Judgement calls and things I couldn't match (please look at these)**
- **"Save this card for next time" is gone** (the canvas has none). Someone with a card already saved still sees it; no new card can be saved from this page. Say if you want the checkbox back.
- **Red on maroon is unreadable** (1.7 : 1), and the canvas only shows promo errors on cream. Inside the summary a promo error or a price error sits on a cream chip.
- **Boxed errors are bold red text**; the canvas markup has maroon, non-bold text in the box but its caption says bold red, so I followed the caption.
- **Promo wording:** kept the existing messages as asked. The canvas words some differently ("Oops! That code isn't valid.", "This code is for your first session with Revie.", "Too many tries. Wait a few minutes...", "Uh-oh! Something went wrong...").
- **A connection drop during Stripe's own call** says "We couldn't reach our payment provider... You won't be charged twice" and not "You haven't been charged", because that is the one case where the outcome is not certain. If the first step fails (no connection), the template hides the form and the way to try again is to refresh: I left that, because showing the form again could create a second booking if the first was made and only the answer was lost.
- **Timezone:** checkout shows the browser's timezone. A different zone picked in the booking panel is not passed on (it was never part of the booking values).
- **The canvas's "Find a new time" colour** is an unresolved placeholder (`color: {C}`); built cream like the other links.
- **The template's purchase checkout** (shipping, price breakdown) no longer exists on this page; its tests were replaced by `CheckoutPage.revie.test.js`. Revie only sells sessions.
- **Not verified:** a real booking on Dev (needs a signed-in client and Stripe), the real Stripe card field's look inside the new box (the styleguide examples do load Stripe's own field, and it looked right), Safari.

**Tests:** `yarn format-ci` clean, 1549 tests pass (new: `CheckoutPage.revie.test.js`, `checkoutFormat.test.js`, additions to `CheckoutPage.promo.test.js`, `NylasBookingForm.test.js`, `coachTraits.test.js`; the template's purchase and booking checkout tests replaced). Server tests not run: nothing in `server/` changed.

**Console / Render steps:** none. No process, field or environment variable changed. (`clients_love` already exists in Dev Console; at cutover it is created in Test and Live like `coach_title`, see `docs/go-live-plan.md`.)

**Dev test steps** (signed-in client, a coach with a connected calendar and Stripe payouts, a Stripe test card such as 4242 4242 4242 4242)
1. Open a session, pick a length, a day and a time, press Book. Checkout opens: slim maroon bar, "Complete your booking.", the summary shows the real title, coach, day, time and length, the price and "No booking fees". Check the time is in your own timezone.
2. Press "Find a new time": you land on the session page on the same length and the same day (on a phone, with the sheet open).
3. **Without a code:** type a note, enter the card and name, press "Book a session · $X". You land on the booking page; the booking is confirmed by the Nylas webhook as before. Open the booking as the coach: your note is under "Additional information".
4. **With a code:** "Have a code?", enter a valid code, Apply: the line "Promo discount (CODE)" appears with the amount, the Total and the Book button drop. Remove it: they go back. Apply again and book: you are charged the discounted total (check in Stripe) and the coach is still paid 80% of the full price.
5. Try a bad code (message under the field, on a cream chip), then the card `4000 0000 0000 0002` (declined): the box says your card was declined and you haven't been charged.
6. Switch off your connection and press Book: "We couldn't reach our servers. You haven't been charged." Refresh to try again.
7. On a phone (or 390px wide): the summary comes first, the Book bar stays at the bottom, nothing is hidden behind it at the end of the page.
8. As a coach on Dev: the profile form requires "Clients love working with me because...", and "Finish your profile" lists it until it is filled. A client's profile does not ask for it.

---

## HANDOFF — 2026-11-25 (session page updates after jobs A and B: canvas changes of Nov 24 to 25)

**Branch / PR:** `session-page-updates`, one PR against `main`. Job B (PR #52) was merged first, so this sits on `main`, not on top of another PR.

**Differences found between the old and the new canvas, and what was built** (from `git diff` of `docs/design/session-page/project/`, and the new `AccountMenu.dc.html`). The design files are committed with the code, as given.
1. **Eyebrows removed** ("The session", "The coach", "Reviews of this session", "The details"; Main, Phone, Reviews). Built; the four messages are deleted. The hero's "SIGNATURE SESSION · ..." label is kept.
2. **Hairline and space above "Get to know {name}." when there are reviews** (Reviews: `border-top: 1px solid rgba(49,4,22,.16); padding-top: 72px`). Built as `SessionCoach afterReviews`.
3. **Quote card with the wave photo** (Main, Phone, Reviews): card padding 36 and a 40px gap on desktop (was 40/44, gap 28), photo 260 x 300 on the left; on the phone the photo is full width, 300 tall, above the quote, padding 24, gap 22. The wave is the canvas's SVG `clipPath` with `clipPathUnits="objectBoundingBox"`. Under the quote: the display name in capitals (Schibsted, 14px, 1.4px spacing), the pronouns in a soft pill (only if set), and an outlined "See {firstName}'s profile ›" button (44px tall, 1.5px maroon border) to her profile. Built as the shared `WavePhoto` (`src/components/WavePhoto/`) with its own test. It keeps `CoachPhoto`'s crop (`object-position: 50% 25%`, the canvas files use 18%) and the initials fallback; `CoachPhoto` now exports `profilePhotoSrcSet()` so both pick the same image files.
4. **Phone quote text is 20px** (was 19). Not in your list; built (desktop stays 24px).
5. **"Before your session" is a chartreuse callout** (`#EAEA73`, maroon text, no border, padding 24/26) showing `pre_work`; hidden when empty. The canvas shows placeholder words ("Maya has a few questions for you once you book."); those were not copied, no invented copy.
6. **Desktop booking panel**: `max-height: calc(100vh - 48px)`, `overflow-y: auto`, `overscroll-behavior: contain` (Main, Reviews). Built on the booking card from 1024px up; checked in a real browser (852px in a 900px window).
7. **Account menu labels** (AccountMenu board, new): "Edit your profile", "Account and payments", coach "Calendar and hours"; order and hover as built in job A. New `SessionTopbar.editProfile` and `SessionTopbar.accountAndPayments` keys, `SessionTopbar.calendar` reworded; the phone menu uses the same items. The template's `TopbarDesktop` strings are untouched.
8. **Review score from 3 reviews** (your list, **not in the canvas**): `reviewScore()` in `sessionPageHelpers.js`, tested for 0, 1, 2, 3 and 7 reviews (34/7 gives 4.9). With 1 or 2: cards, no score, badge "★ 1 review" / "★ 2 reviews"; with 0 unchanged.
9. Canvas differences with nothing to build: the Main, Phone and Reviews hero photo is now a real picture instead of a "Photo" placeholder (`CoachPhoto` already does this), and `canvas.json` only re-encodes dashes and adds the AccountMenu board.

**Not in the canvas / couldn't match**
- **Review score rule (item 8) and the decision wording.** The two Nov 25 DECISION blocks did not arrive: the message still held the placeholder line "[PASTE THE TWO NOV 25 DECISION BLOCKS ... HERE]". The entries in `docs/decisions.md` are written from your brief and say so; replace them with the planning project's text if it differs.
- **Phone spacing above "Get to know" with reviews**: the canvas has only the desktop value (72px). On the phone I used a hairline and 40px (below the usual 56px column gap); say if you want it different.
- **Initials in the wave** are 30% of the shape's width, at most 88px (the canvas has no no-photo state for the wave).
- **The quote card needs a quote.** As before, no `clients_love` means no card, so a coach without one has no large photo or profile button in this section (the hero still has her photo and name link).
- **Not verified:** the real page signed in on Dev (the styleguide fixtures stand in), a real scroll inside the booking card with "More dates" open (computed style checked, not the scroll), Safari's handling of the clip-path on a photo.

**Checked:** `yarn format-ci` clean; client tests 1512 passed (105 suites). Styleguide screenshots at 1440 and 390 wide of `FullPage` and `FullPageWithReviews` were taken (headless Chrome, `?bare=1`); the example pages now use that bare mode too.

**Dev test steps** (nothing to change in Console, process or environment)
1. Open a session with a quote on its coach's profile (`clients_love` set) and a few reviews on Dev, at desktop width: no grey labels above the sections; below the reviews a hairline, then "Get to know {name}." with the photo large in the wave, her name in capitals, pronouns if set, and "See {name}'s profile ›" opening her profile.
2. Same on a phone: the photo sits above the quote.
3. A session with `pre_work` shows the chartreuse "Before your session" card with exactly that text; clear `pre_work` and it disappears.
4. Open "More dates" on a short window (or zoom the browser to 200%): the booking card scrolls inside itself and Book is reachable.
5. Reviews: a session with 1 or 2 reviews shows the cards, no big score and "★ 1 review"/"★ 2 reviews" in the hero; with 3 or more, the score and "★ 4.x · N reviews"; with none, no section and "New to Revie".
6. Sign in as a client and as a coach, open the account menu: "Edit your profile", "Account and payments", and for coaches "Calendar and hours".

**What's next**
- Reuse `WavePhoto` on the coach profile page (its query needs the two scale image variants).
- Decide on the phone spacing above "Get to know" with reviews.

**Blocked / needs a decision**
- Replace the two decision entries if the planning project's wording differs.

---

## HANDOFF — 2026-11-26 (session page redesign, job B: booking panel, phone sheet, can't-book states, coach photo, topbar fixes)

**Branch / PR:** `session-page-job-b`, one PR against `main` (job A, PR #51, is merged), not merged.

**What changed**
1. **Booking panel** (desktop, sticky right): "Book with **{First name}**", then 1 Choose your session (full-width radio rows, name and price), 2 Pick a day (a five-day strip; "More dates" opens a month grid with 38px circles, "Fewer dates" closes it), 3 Pick a time (three-column buttons, "10:00 am"), "Times in your timezone ({city}) · Change", then "Total for N min" with the 44px price and "No booking fees", the chosen time as a line ("Fri 27 Nov · 10:00 am · 30 min", or "Pick a time to book."), the maroon "Book a session" button, "Free to cancel up to 48 hours before.", and "Not sure {name}'s the one? Ask her first." with an outlined "Message {name}" (the existing inquiry dialog). **All booking logic is unchanged** (Nylas slots, the server's notice and working-hours filters, one fetch per length, the price/length check, the submitted values); no promo field.
2. **Phone:** a bottom bar ("$60 · 30 min", "Next: Fri 27 Nov", solid "See times") that opens a sheet (handle, "Book with **{name}**", close ×, the same three steps, a sticky total and Book button, "Free to cancel..." with a small "Message {name}" link). Its open state is `?orderOpen=true`, so the back button closes it; Escape, × and tapping the dimmed page close it.
3. **Can't-book states:** a client sees the prices, "{Name} isn't taking bookings yet.", "{She's} setting up {her} calendar. Message {her}, or find a coach who's free now.", a solid "Find another coach" and an outlined "Message {name}". The coach on her own session sees the checklist restyled: "Clients can't book **this session yet.**", "ONE STEP LEFT" / "{N} STEPS LEFT", a forest circle with a chartreuse tick and a word ("Connected", "Added", "Done") when done, a dashed circle with a bold label and a maroon action ("Connect →", "Reconnect →", "Add →", "Finish →") when not; the three rows and the reconnect-needed state from PR #49 are kept. Pronouns: she/her and he/him as set; they/them, other sets, or none read "They're ... their ... them".
4. **Job A fixes:** no bolding on the description's first sentence or the quote card (titles only). **`coach_title`** (short text, 40 characters) is required of coaches like the four traits and counts toward "Finish your profile"; **`clients_love`** (long text, 200 characters, optional). Both are on the coach's profile form with those limits as hard stops (the browser stops typing at the limit; there is no live counter). They show on the session page once filled (hero line; orange quote card).
5. **Topbar:** the canvas's logo (`src/assets/revie-logo-avatar.svg`, saved from the canvas asset `6b9c1b15...`) at 66px; even spacing (the extra margin before Inbox is gone); the account menu restyled to the tokens (cream card like the booking panel, maroon Bio Sans, lavender hover) with coaches' items **Your sessions, Calendar, Profile settings, Account settings, Log out** and clients' **Your bookings, Profile settings, Account settings, Log out**; and "This is your session." is now a slim full-width lavender strip under the topbar ("Edit session →" on the right, 48px tall) instead of the big maroon block.
6. **Shared coach photo** (`src/components/CoachPhoto/`): the sticker capsule (photo in a pill tilted -3deg, chartreuse pill behind it offset and tilted +4deg, no frame), `object-fit: cover` at `50% 25%`, lavender with maroon TT Commons Bold initials (30% of the capsule's width) when there is no photo; used in the session page hero. **No help text on the photo upload** (the "Tip" and the ".JPG or .PNG" line are removed from the profile form) and no "position your photo" step. Decision "Coach photos are cropped in the browser" (Nov 24) is at the top of `docs/decisions.md`.
7. **Tests:** client suite **1496 passing** (104 suites), server 1128, format check clean. New or rewritten: the booking steps keep today's behaviour (times in the viewer's zone, nothing submitted until a time is picked, the price-length check, refetch per length, submitted values), the day strip and month grid, the phone bar and sheet (opens, books, closes), the client and coach can't-book states with pronouns, `coach_title` required for coaches only and the limits, the menu items by user type, the notice strip, the photo with and without a photo, and the image variant definitions. The old OrderPanel and booking form tests were updated to the new words and structure, not loosened.

**Image variants used:** **`scale-small`** (`w:400;h:800;fit:scale`) and **`scale-large`** (`w:800;h:1600;fit:scale`), added to the session page's listing query (`ListingPage.duck.js`: `imageVariant.*` parameters and `fields.image`; helper in `src/util/profileImageVariants.js`). `fit:scale` keeps the photo's own shape inside the box, so both width and a tall height are given. **Checked against Dev's Integration API** (read-only, dimensions only): a real profile image came back as `scale-small` 400x475 and `scale-large` 800x950, next to the usual 240x240 square. Only the listing page asks for them so far; the profile page, checkout summary and session cards need the same two additions when they adopt `CoachPhoto`. `CoachPhoto` falls back to the square variants only on a page whose query did not ask for the scale ones.

**Screenshot:** `docs/design/session-page/hero-photo-and-initials-desktop.png`: the built hero with a photo (top) and with initials (bottom), at desktop width, from `/styleguide/c/SessionPage/HeroWithPhotoAndWithInitials/raw?bare=1`. The photo is a drawn tall portrait (no real person, no brand photo), in the shape of a real profile image. I also looked at a real portrait locally (not committed): it crops as intended. Phone and desktop views of the panel, the sheet and the three states were checked in the same styleguide and match the canvas.

**Where it differs from the canvas, and why** (change any):
- **"Bookings open up to 90 days ahead."** under the month grid is left out: the real horizon is the coach's setting (up to 90 days, often 30), and a fixed sentence would be wrong for most coaches. The line is "Bold dates have times free."
- **The timezone reads a city** ("Los Angeles", from the IANA name), as the canvas's "(London)"; "Change" opens a plain select below the line.
- **One length only:** the "Choose your session" step is left out and the steps renumber (a choice of one is no choice).
- **The month grid is built by hand** (Monday first, 38px circles), not the template date picker restyled; the reschedule panel still uses the old picker.
- **The price breakdown under the form is gone**; the total is the chosen length's price (no client fee). The price/length check still runs and its error still shows.
- **The phone bar shows the first length's price and length** (what the sheet opens with); it does not follow a different length picked in the sheet.
- **A phone showing a can't-book state gets the card inside the page**, not a bar: there is nothing to open a sheet for.
- **"Finish →"** for the profile row (not "Add →"), so a screen reader's spoken name ("Finish your profile") contains the visible word.
- **Not carried over:** the optional Console "call to action" button the template showed beside a pending-approval notice; the live character counter on the two new fields; "Message {name}" is hidden on the coach's own session.
- **Hover, focus and "pressed" states are mine** (pink hover, lavender focus ring), as in job A.
- The template's grey default avatar and the old square photo preview still appear **elsewhere** (inbox, profile form preview, reviews) until those pages adopt `CoachPhoto`.

**Console / Render steps:** none for this PR. `coach_title` and `clients_love` are already in Dev Console; their limits (40 and 200) are in code. For cutover they are logged in `docs/go-live-plan.md` (Test and Live; keys must match exactly). Not at sign-up, so a coach is asked the first time they open the profile form or when "Finish your profile" shows on their session.

**Dev test steps** (Dev is private, so sign in first; use a coach with a bookable session, plus a coach who is not set up, plus a client account):
1. **Client, desktop (1280px):** open a bookable session. The booking card is on the right and sticks as you scroll. Click each length (the day strip and times refetch), pick a day on the strip, then "More dates" and pick a day on the grid (the strip jumps to it), pick a time: the summary line, "Total for N min" and the price update. Book: you land on checkout with that time and length, as before.
2. **Notice period:** a coach with a 24-hour notice shows no time inside the next 24 hours.
3. **Timezone:** "Change" opens the select; switch zone and the times and days move; the pick clears.
4. **Message:** "Message {name}" opens the existing dialog (signed out, it sends you to sign up first).
5. **Phone (or 375px):** the bar at the bottom; "See times" opens the sheet; pick and book; the back button closes it; the page behind does not scroll while it is open.
6. **Can't-book, as a client:** open a session of a coach with no calendar connected: the prices, the sentence with her pronouns (try a coach with she/her, one with they/them and one with none), "Find another coach", "Message {name}". On a phone the same card sits at the bottom of the page.
7. **Can't-book, as the coach** on her own session: "Clients can't book **this session yet.**", "N STEPS LEFT", ticks for what is done. Disconnect Google on a test coach to see "Reconnect →". Finish the steps and it becomes the booking card.
8. **Profile form (coach):** `coach_title` is required (try saving without it), stops at 40 characters; `clients_love` is optional and stops at 200. The photo upload has no tip or file-size line. Fill both and open the session page: the one-line title under her name, the orange quote card.
9. **Photo:** upload a tall photo and a wide one: the session page hero shows the capsule filled, face near the top. Remove the photo (or use a coach with none): lavender capsule with her initials.
10. **Topbar:** the logo is the lavender circle R; the spacing between the links is even; as a coach the menu is Your sessions, Calendar, Profile settings, Account settings, Log out; as a client Your bookings, Profile settings, Account settings, Log out. On your own session the slim lavender strip sits right under the bar.

**Not verified:** I could not sign in to the private Dev marketplace, so the real `/l/...` page was never opened. Checked instead: the same components in the styleguide with fixtures at desktop and phone width, the unit tests, and the image variant syntax against Dev's Integration API. Specifically unchecked: the real booking card beside the real page (sticky, overlapping the hero), a real booking all the way through checkout from the new panel, the sheet's back-button behaviour on a real phone, the bar against iOS's bottom safe area, the coach's own-session strip and menu with real accounts, and a production build (`yarn dev` compiled without warnings). The photo's initials size uses CSS container units (Chrome 105+, Safari 16+); older browsers get a fixed size.

**What's next**
- Run the Dev test steps and tell me what looks off.
- Move the profile page, checkout summary and session cards onto `CoachPhoto` (each query needs the two scale variants).
- The words "listing", "order" and "request" still appear in places outside this page (inbox, emails, checkout); the "no sale/order/request/listing" decision is not yet swept.

---

## HANDOFF — 2026-11-25 (session page redesign, job A: topbar, hero and page sections)

**Branch / PR:** `session-page-job-a`, one PR against `main`, not merged. **Job B (booking panel, phone sheet, can't-book states) is not started**; the panel's logic and layout are untouched and it still sits right of the content on desktop.

**What changed**
1. **Decisions recorded** at the top of `docs/decisions.md`: design approved Nov 16; title bold after the last comma; coach traits entered on the profile and copied to sessions; "Lived experience" is the label for identity tags; no "sale / order / request / listing" wording anywhere visible.
2. **The approved canvas is copied into `docs/design/session-page/`** (all six boards plus `canvas.json`, and a README saying which job builds which). I read it with the Artifact tool, so no files were needed from you. Icons: the five I needed from `~/Desktop/Revie/Icons` are in `src/assets/icons/` (paths also inlined in `SessionIcons.js` so they take the text colour).
3. **Topbar** (`SessionTopbar.js`, used on the session page only): lavender R at 66px (the repo's existing `revie-logo-mobile.png`), Schibsted all-caps links. Signed out: Find a coach, About, Blog, For coaches, underlined "Sign in", lavender "Get started" pill. Signed in: Find a coach, About, Blog, Inbox with the pink count, initials avatar with the account menu. Phone: logo and menu (plus inbox and initials when signed in, as the phone canvas shows). It keeps the "logged in as" banner and the confirm-your-email reminder the old bar carried.
4. **Maroon hero**: "SIGNATURE SESSION · 30, 60 OR 90 MIN" (from the price variants; "30–90" on a phone) with a hairline; title Regular with the part after the last comma Bold (all Bold with no comma); quick facts; the coach row with the tilted capsule photo over chartreuse, name linking to her profile, pronouns pill, certification pill, "UK · English, Spanish", "★ New to Revie" (or "★ 4.7 · 3 reviews" once there are reviews), and at most four lived-experience tags (periwinkle, pink, orange, never chartreuse) with "+N more" opening a centred "{First name}'s **been there.**" dialog (Escape, ×, or clicking outside closes it; focus returns to the button).
5. **The session** (first sentence large, the rest in body text, "Read more" for further paragraphs, a "Before your session" card from `pre_work`), **"You'll walk away with"** (periwinkle band, chartreuse numbers in forest circles on a thin line, hidden without outcome 1), **the coach** ("Get to know **{First name}.**", the orange quote card when she has written one, coaching style in pink, tools in periwinkle, "Read {First name}'s story" opening the bio and her social link), **"Good to know."** (maroon band, four cards), **reviews** (hidden at 0; with some, the average, the two latest, "See all N reviews"). The old details list, map, "About the provider" and the second "Reviews (0)" are gone.
6. **Layout:** content left, booking panel right and sticky from 1024px up. Both Console layout choices ("carousel" and "cover photo") now render this page (`routeConfiguration.js`, 3 lines; the cover-photo component is untouched but no longer routed).
7. **Tests:** client suite 1441 passing (100 suites), format check clean; no server code changed. New: title bolding, outcomes hidden without outcome 1, tags capped at 4 with "+N more" and the dialog, reviews hidden at 0, prep fact hidden when empty, plus the helpers (description split, lengths, tag colours, safe social links) and the quote, story and Good to know sections. The two old ListingPage layout tests were replaced by one that checks both layouts render the new page.
8. **Looked at in the browser** (desktop 1024 and phone 375) through a new styleguide example, `/styleguide/c/SessionPage/FullPage` and `.../FullPageWithReviews` (fixture coach and reviews; the booking panel is a placeholder box). That check found and fixed a real bug: the outcomes line made the whole page scroll sideways.

**Fields: which exist, which do not** (tell me what to do about the two that do not):
- **"Clients love working with me because..." does not exist** as a field. The orange quote card therefore does not show yet. The page reads it from the coach's public profile data under the key `clients_love` and omits the card while it is empty.
- **The coach's one-line title does not exist either.** Same treatment, key `coach_title`; the line is omitted.
- Both are described in `docs/onboarding-fields.md` ("planned, not in Console yet"). To switch them on: create the two user fields in Console (Dev now, Test and Live at cutover), add them to the coach profile form, decide whether they are required. The key names are in one file, `SessionPage/coachFields.js`, if you want different ones.
- Everything else comes from existing fields on the coach's profile (pronouns, certifications, location, languages, "More about me...", communication style, Tools & Modalities, social link, bio), with labels from Console.

**Where it differs from the canvas, and why** (change any):
- **The lead sentence** is only the first sentence of the description, as you wrote it; the canvas set two sentences large. I applied "bold after the last comma" to the lead sentence and to the quote card as well, to match the canvas's two weights. Your call whether either should be plain.
- **The quick fact reads "Short prep questionnaire"** (your brief), not the canvas's "Prep before the session".
- **The dialog title is "{First name}'s been there."** (your brief; the canvas said "lived experience"); its small line is "Lived experience {name} brings to coaching" (the canvas's "she brings" would guess a pronoun).
- **The certification pill shows Console's label** ("ICF Certified Coach (ACC)"), longer than the canvas's "ICF ACC". Shortening is a Console label change.
- **One social link, not two.** She has a single `sociallink` field, so one round icon (LinkedIn, Instagram or a plain link, by site); only http(s) links are used.
- **Review cards show the month only** ("Oct 2026"), not "60 min session": the length is not on the review the API returns. Reviews under 5 stars show the empty stars dimmed.
- **No coach photo** shows initials in the capsule.
- **The phone menu** (what the hamburger opens) is not in the canvas; it is the same links one per line in a simple sheet.
- **Hover and focus states are mine** (the canvas has none for most): underline on links, pink on pills and buttons (the brand's hover colour), lavender focus ring.
- **px radii** I kept the canvas's 28, 32 and 40px (quote card, dialog, "Get started"); the CSS audit counts them as hardcoded radii.
- **Topbar scope:** only the session page has the new bar. Changing it everywhere would have changed search and checkout, which you said not to touch.

**Things to know before merging**
- **There is no "Message {name}" on the session page until job B.** It lived in the old "About the provider" card, which the design drops; job B adds it to the booking panel. The dialog and its wiring are kept (`SessionInquiryModal.js`, opened by `onContactUser`). If clients must be able to message coaches in the meantime, do not ship job A alone.
- The booking panel's own words ("order", "listing") were not swept for the "no sale/order/request/listing" decision; that belongs with job B.
- `OrderPanel` still contains a second, hidden h1 for its phone sheet (job B).

**Console / Render steps:** none. No process, field or environment variable changed. (Creating `coach_title` and `clients_love` is optional and described above.)

**Dev test steps.** Dev is private, so sign in first; use a session whose coach has a photo, pronouns, a certification and several "More about me" tags, then one with none.
1. Open a session page (`/l/...`). Desktop: maroon hero full width under the maroon bar, booking panel at the right, sticky as you scroll, overlapping the hero's right side as in the canvas. No sideways scroll bar (checked at 1024px and on a phone).
2. Title: Regular up to the last comma, Bold after it. Try a title with no comma (all Bold).
3. Hero facts: Video call; **Next available {day}** appears a moment after load, in your own timezone (check it against the booking panel's first day); "Short prep questionnaire" only if the session has "What happens before the session?" text.
4. Tags: with more than four, "+N more" opens the dialog; Escape, × and a click outside all close it. With four or fewer there is no button. No chartreuse tag.
5. "New to Revie" with no reviews; leave a review on a test booking and it becomes "★ 4.x · N reviews", linking down to the reviews section, which is absent at 0.
6. Outcomes band: three numbers; clear outcome 2 and 3 in the session editor and it shows one; clear outcome 1 and the band disappears.
7. "Read more" and "Read {name}'s story" open and close; a profile with a LinkedIn or Instagram link shows the matching round icon, opening in a new tab.
8. Signed out (a private window sees the sign-in page first; on Live-like public settings the page itself): the header ends in "Sign in" and "Get started". Signed in: Inbox with the pink count, and the initials menu opens (Your sessions, Profile settings, Account settings, Log out).
9. Phone width (or your phone): same order in one column, "30–90 MIN" in the label, the hamburger opens the menu, the booking bar at the bottom still works.
10. Your own session (as the coach): the "pending approval" or "payout details missing" notice still shows above the hero.

**Not verified:** I could not sign in to the private Dev marketplace, so the real `/l/...` page with the real booking panel beside it was never opened in a browser; what I checked was the same components in the styleguide with fixtures, the unit tests and the layout numbers. Specifically unchecked: the real booking panel in the new right column (sticky, and its phone bottom bar with the new page), the topbar signed in (account menu, Inbox count, the email reminder), server-side rendering and hydration of the new topbar, "Next available" against real availability, and a production build (`yarn dev` compiled without warnings).

**What's next**
- Run the Dev test steps and tell me what looks off; then job B.
- Decide about the two missing fields (`coach_title`, `clients_love`).
- Job B: booking panel, phone sheet, can't-book states, "Message {name}", the "no listing/order" words in the panel.

---

## HANDOFF — 2026-11-25 (client declines the calendar invite: told once that the session is still booked)

**Branch / PR:** `declined-invite-email`, one PR against `main`, not merged.

**What changed**
1. **When a client declines the coach's calendar invite, Revie emails them once** (Postmark, new template `calendar-invite-declined-client`, subject "Your session is still booked"): "You declined the calendar invite for {session} with {coach} on {date, time, zone}. Your session is still booked. To cancel, use Revie: [See your booking]. Cancelling within 48 hours of the session is charged in full." In the client's own timezone; it does not suggest messaging the coach. **Nothing goes to the coach.**
2. **Detection uses the `event.updated` notice we already handle** for the coach-delete logic, so there is **no new Nylas trigger to add**. It goes through the same gate first: only the booking's own coach grant and calendar count, so a guest's own copy (a client who is also a coach) and any other event are ignored. Only the booking's own client counts (matched by email, ignoring case); the coach or any other guest declining is ignored. A decline cancels and refunds nothing.
3. **Once per booking**, however many times they decline, accept and decline again, or Nylas repeats the notice. **Not sent** if the booking is already cancelled, the session has started or passed, or the transaction is no longer a live one. A reschedule does not stop it (still booked, at the new time). It rides the existing email queue, so a failed send is retried (three tries).
4. **Sentry:** tag `postmark-declined-invite-failed` after the third failed try, with the booking id and the address's domain only (no address, no name).
5. **Tests:** server 1128, client unchanged (no client code touched), format check clean: a decline queues one email; a second decline queues none; guest copies, other attendees, the coach, other events, other calendars, cancelled and passed bookings are ignored; the send skips a booking cancelled in the meantime; the Sentry tag on failure.

**Render Shell commands (Dev service), after merge and deploy.** The create script adds only what is missing and `--only` limits it to this template, so none of your other templates' wording is touched. Check first:
```
node scripts/postmark-create-templates.js --dry-run --only calendar-invite-declined-client
```
Expect `valid   calendar-invite-declined-client` and "Dry run: nothing created." Then create it:
```
node scripts/postmark-create-templates.js --only calendar-invite-declined-client
```
Expect `created  calendar-invite-declined-client`. **No Nylas dashboard step:** it relies on the `event.updated` trigger that is already on the webhook destination for the coach-delete refund. (If a coach deleting an event from Google already refunds on Dev, it is on.)

**Dev test steps.** You need a Dev coach with a bookable session, and a **client test account whose email is a Google account** (so the invite lands in a Google Calendar you can open), with `POSTMARK_SENDING_ENABLED` on for Dev.
1. **Book** a session as that client (more than 48 hours ahead is fine). The coach's calendar event invites the client; the invite shows in the client's Google Calendar.
2. **Decline it:** in the client's Google Calendar, open the event and choose **No** under "Going?". Within a minute or two: the client gets **"Your session is still booked"**, with the session, coach, time in their zone and a **See your booking** button; nothing arrives for the coach. In Render's logs: `[nylas] client declined the invite for booking ...: email queued`, then `[postmark] sent declined-invite to client`.
3. **Once only:** change the answer to **Yes**, then **No** again, and decline once more. **No second email.**
4. **Delete instead of decline** (a second booking): in the client's Google Calendar delete the event (choose to notify the organiser if Google asks). Google should record that as a decline, and the same email should arrive. **If it does not, tell me**: that is the one thing I cannot confirm from here.
5. **Cancelled booking:** book again, cancel it from Revie, then decline the (removed) invite or any leftover copy: nothing is sent.
6. **Someone else declining:** invite another guest to the coach's event by hand in the coach's Google Calendar, decline as them: nothing is sent. The coach declining their own event: nothing is sent.
7. **The booking is untouched** throughout: still booked on the order page, nothing refunded, the coach's calendar event still there.
8. **A failed send** (only if you want to see the alert): unset the Postmark token or use a bad template alias on Dev for a minute, decline, wait for three ticks: Sentry gets `postmark-declined-invite-failed` once.

**Judgement calls (change any):** the email goes out on the next sweeper tick, so up to about a minute after Nylas's notice; "still booked" is not sent to a booking whose transaction is not accepted (for example a late-cancelled one), since it would be untrue; the copy says "Cancelling within 48 hours of the session is charged in full" always, as you wrote it, even when the session is further away.

**Not verified:** nothing ran against Nylas, Google, Postgres or Postmark (tests use fakes). In particular unverified: that Nylas's `event.updated` notice for Google carries `participants` with `status: "no"` after an invitee's decline (if it carries no guest list, the code reads the event from Nylas instead, which should have it); that deleting the invite from the client's own calendar produces that same decline; and how the email looks in a real inbox.

**What's next**
- Run steps 1 to 4 and tell me whether the delete case (step 4) produces the email.
- At cutover: the production template (`docs/go-live-plan.md`).

---

## HANDOFF — 2026-11-24 (a coach's Google connection breaks: detected, bookings stop, coach told once)

**Branch / PR:** `grant-expired-reconnect`, one PR against `main`, not merged.

**What changed**
1. **Detection, three ways.** Nylas webhooks `grant.expired` and `grant.deleted` for the coach's stored grant; a **daily check** of every coach's grant (also a few minutes after each deploy) in case a webhook is missed; and the reconcile loop looking at each already-marked coach every minute. The state is `calendarStatus` (`connected` or `reconnect_needed`, plus when, why and whether the email went out) in the coach's own **private** user data, where the reconcile loop reads it.
2. **Bookings stop** the same way as "no calendar connected": the coach's sessions are switched off (clients see "This coach isn't taking bookings yet", no times are offered), and the server refuses to start a booking or a price check on one of them even from an old page (the checkout says "This coach isn't taking bookings right now"). **Existing bookings are not touched.**
3. **The coach is told:** the Calendar page shows **"Reconnect needed"** with a maroon **"Reconnect Google Calendar"** button instead of "connected"; the setup card on her sessions shows the calendar row as not done ("Reconnect your calendar", straight to the Google connect route); and **one Postmark email**, subject "Reconnect your calendar to keep taking bookings", one button "Reconnect calendar" (to the Calendar page, so it works if she is logged out). **Once per break**, not daily: it is stamped when sent, a failed send is retried but never doubled, and nothing is sent while `POSTMARK_SENDING_ENABLED` is off.
4. **Reconnecting clears it:** the connect callback clears the mark and sets her sessions up in the same request, so they are bookable at once; if the grant starts working some other way, the loop clears it within the minute. No second email. A later break gets its own one email.
5. **Sentry:** tag `nylas-grant-expired` with the coach id and the reason, nothing else (no grant id, token or email; a test checks).
6. **A safeguard you did not ask for:** if the daily check finds *every* grant broken (three or more), it flags nobody and reports `nylas-grant-check-suspicious`. That pattern means our Nylas setup is wrong (a wrong region or key answers 404 for every grant, as the EU/US move could), not that every coach broke. A Nylas outage or rate limit is never treated as a broken grant.
7. **Tests:** server 1082+ and client (see the PR), format check clean: webhook marks reconnect_needed; the daily check catches a missed one; not bookable while broken (listing switched off, no booking can start); one email per break (duplicate webhook, the loop, failed sends, sending off); reconnect clears it and re-arms.

**Render Shell commands (Dev service), after merge and deploy**
1. **The email template.** Check first, then create. The create script only adds what is missing here (`--only` limits it to this one template; it will not touch your other templates' wording):
```
node scripts/postmark-create-templates.js --dry-run --only calendar-reconnect-coach
```
```
node scripts/postmark-create-templates.js --only calendar-reconnect-coach
```
   The dry run should say `valid   calendar-reconnect-coach` and "Dry run: nothing created."; the second should say `created  calendar-reconnect-coach`.
2. **The Nylas webhook triggers** (see the next section for doing it by hand instead). `--dry-run` shows what it would add:
```
node scripts/nylas-add-grant-triggers.js --dry-run
```
```
node scripts/nylas-add-grant-triggers.js
```
3. **Check every coach's grant right now** (the same as the daily check; counts only, no names):
```
node scripts/nylas-check-grants.js
```

**The Nylas dashboard step (the one thing only you can do if the script cannot).** Webhook destination `https://revie-dev.onrender.com/api/nylas/webhooks` needs two more triggers: **`grant.expired`** and **`grant.deleted`**. Script above does it by API (like the booking triggers, because the dashboard is behind on some). By hand: Nylas Dashboard, your Dev application, **Notifications** (Webhooks), open the destination, **Edit**, tick `grant.expired` and `grant.deleted` under Grants, Save. Nothing else changes; the signing secret stays the same.

**Dev test steps.** You need a Dev coach with a connected Google Calendar, a payout account and a bookable session, and a client account in another browser.
1. **Revoke Revie's access in your Google account (this is what breaks it).** In the Google account that is connected as the coach: go to **myaccount.google.com/permissions** (Google Account, then **Security**, then **Your connections to third-party apps and services**, or "Third-party apps with account access"). Find the app named **Revie** (it will say **Nylas** while Dev is still on the Nylas sandbox app, because the Google consent screen shows Nylas's own app there), open it and choose **Delete all connections** / **Remove access**. That makes Google refuse the connection. (Do not delete the Revie *Google Cloud* project; this is only the coach's grant.)
2. **Make it show up now** rather than waiting for Nylas to notice (a `grant.expired` notice can take minutes to hours; the daily check within a day):
```
node scripts/nylas-check-grants.js
```
   Expect `"marked":1`.
3. **Within a minute**, as that coach: **Account, Calendar** says **"Reconnect needed"** with a maroon **"Reconnect Google Calendar"** button, not "connected". Open one of her sessions: the setup card shows the calendar row not done as **"Reconnect your calendar"**.
4. **As the client** (refresh): the same session says **"This coach isn't taking bookings yet"**, no booking form. If you left the checkout open from before, paying is refused with "This coach isn't taking bookings right now".
5. **The email:** the coach gets one "Reconnect your calendar to keep taking bookings" with a **Reconnect calendar** button (if `POSTMARK_SENDING_ENABLED` is on for Dev). Run the check from step 2 again, and wait a few minutes: **no second email**.
6. **An existing booking** made before the break is still there, unchanged, on both sides.
7. **Sentry:** an event with tag `nylas-grant-expired` and the coach's id (no email or token).
8. **Reconnect:** press the button, sign in to the same Google account, allow. You land on the Calendar page saying connected; the session is bookable again **at once**, and within a minute the client's page too. **No second email.**
9. **Then break it once more** (step 1 again): a **new** email, once.
10. **Webhook route (once the triggers are added):** after step 1, check Render's logs for `[nylas] grant.expired -> reconnect-needed` (the notice itself), within minutes to hours.

**Judgement calls (change any):** the daily check runs about 3 minutes after each boot and every 24 hours after, not at a fixed clock time. A coach with no published session is covered by the daily check and by the webhook, but not by the per-minute look (that loop only visits coaches with a published session). The email goes to the account email, in the first name of the coach.

**Not verified:** nothing ran against Nylas, Sharetribe, Postgres or Postmark (tests use fakes). Specifically unverified: the exact `grant.expired` payload (I read the grant from `data.object.grant_id`, then `data.grant_id`, then `data.object.id`); that Nylas's `GET /v3/grants/:id` returns `grant_status: "invalid"` for a revoked Google grant (it is documented, but if it returns something else the daily check would see it as "unknown", and the webhook is then the only detector: tell me what it printed); that the Integration API returns `privateData` in `users.query` (the reconcile loop relies on the same); the Calendar page and card as the coach actually sees them.

**What's next**
- Check the Dev result of steps 1 to 4, especially what `GET /v3/grants/:id` really returns.
- At cutover: the production webhook triggers and template (`docs/go-live-plan.md`).

---

## HANDOFF — 2026-11-23 (promo codes: Revie-funded, out of Revie's commission only)

**Branch / PR:** `promo-codes`, one PR against `main`, not merged. Decision recorded in `docs/decisions.md`; the detail in `docs/tech-constraints.md` ("Promo codes").

**⚠️ Run the spike BEFORE merging. I could not run it myself.** You asked me to start with a no-money speculative initiate on Dev and stop if Sharetribe refused. That needs a logged-in client's session (the Marketplace API only prices a booking for a logged-in user), and I do not have one and must not create an account or type a password. So I built everything else (all of it unmerged and inert until deployed) and wrote the spike as a script for you. If it is refused, **do not merge**: tell me and the line-item shape changes. The docs say Sharetribe accepts it (negative lines are allowed; the only rule is payin and payout each >= 0 and, for Stripe, payin >= payout), but it has not been tried.

**What changed**
1. **The money.** A code adds `line-item/promo-discount`, a negative line **for the client only**. The coach's payout is untouched because the provider commission is calculated from the session line alone, so nothing needed "adjusting". £100 session, 15% off: session £100 (both), discount -£15 (client only), provider commission -£20 (coach only). **Client pays £85, coach is paid £80, Revie keeps £5** before Stripe's fee (£20 without a code).
2. **Ceiling 15%, in code**: refused at checkout, in the line-item builder and by the script; never above the commission, compared in money so a minimum-amount commission is respected.
3. **Codes** live in Postgres (`promo_codes`, `promo_redemptions`), created at boot and by the script: code, percent, expiry, max total uses, uses so far, max uses per customer (default 1), first-session-only, active.
4. **Checkout:** "Have a code?" link, Apply, then an "applied" line with Remove; the order breakdown shows "Promo discount (CODE)" as its own line and the total updates before payment. Friendly errors: "That code has expired.", "This code is for your first session only.", "That code isn't valid." (always, for an unknown or switched-off code), and more. One code per booking. Hidden once a booking exists (its price is then fixed). The listing page's estimate still shows the full price.
5. **Server decides everything**: the percentage comes from the database; the caller is identified from their own session; the code travels as server-only data, never to Sharetribe's own API. **8 wrong guesses per 10 minutes** per user, then "Too many tries". A refused code stops the booking before Sharetribe is asked. Inquiry path (`transition-privileged`) refuses codes.
6. **First session only** is read from Sharetribe with the client's own session (their own orders only): a booking counts if it reached `confirm-payment` and was not later refunded in full (cancel, decline, expire). A late-cancelled one counts. Also covers bookings from before codes existed.
7. **Uses:** reserved when the booking starts (counts against total and per-client caps, under a row lock so the last use cannot be taken twice), **paid** when the booking is accepted, **released** if payment expires, the booking is declined or expires, a reservation never got a booking (30 min), or the client is **refunded in full**. A late cancel stays consumed. A 60-second job does this from Sharetribe's transition history.
8. **Cancel / late cancel / refund / reschedule unchanged**: they act on what was paid (the full refund reverses every line: £85; late cancel keeps £85 and pays the coach £80; reschedule recalculates nothing). The client's "You're booked" email and the order page show the discount.
9. **No Console change, no transaction-process change, no new release.**
10. **Tests:** server 1010, client 1378, format check clean (about 130 new).

**Your steps, in order**
1. **Spike (your terminal, before merging).** Needs a Dev TEST client's email and password (typed in your terminal, hidden, used once, never printed). Use the id of a Dev coach session (the uuid at the end of its page URL). It asks Sharetribe for a speculative initiate (the price check the checkout already does): no booking, no card, no money.
```
op run --env-file=.env -- node scripts/promo-line-item-spike.js <listing-id> 15
```
   Expect: "SHARETRIBE ACCEPTED IT", payin 85% of the session price, payout 80%, "Revie keeps" the difference. If it prints "REFUSED", paste me the line.
2. **Merge, let Render deploy.** The tables are created at boot ("promo code tables ready" in the logs).
3. **Render Shell (Dev service):**
```
node scripts/promo-codes.js create NEWYEAR15 --percent 15 --first-session-only --expires "2027-02-01 00:00" --tz America/Los_Angeles --max-uses 50 --per-customer 1
```
```
node scripts/promo-codes.js create WELCOME10 --percent 10 --first-session-only --per-customer 1
```
```
node scripts/promo-codes.js list
```
   `list` should show both ACTIVE, NEWYEAR15 expiring `2027-02-01T08:00:00.000Z` (midnight Los Angeles), WELCOME10 never expiring with no cap. Other commands: `show CODE` (every use), `deactivate CODE` / `activate CODE` (stops new uses; existing bookings are untouched). Any percentage above 15 is refused.
4. **Postmark template (Dev service shell, where the Dev Postmark token is set).** Check first, then replace just this one template. **This replaces any wording you edited in Postmark for "You're booked"**; if you have, re-apply it after (or paste the two discount lines into the Postmark template instead: `{{#fullPriceText}}{{.}}{{/fullPriceText}}` and `{{#discountText}}{{.}}{{/discountText}}` above "Total paid").
```
node scripts/postmark-create-templates.js --dry-run --only booking-confirmed-client
```
```
node scripts/postmark-create-templates.js --overwrite --only booking-confirmed-client
```
5. **Real codes go on Live at cutover** (logged in `docs/go-live-plan.md`, with the Live service's Postgres, the production Postmark template and the spike against Live). NEWYEAR15 and WELCOME10 here are Dev test codes.

**Test steps on Dev** (after steps 1 to 4). You need two test clients: **A** with no earlier paid booking, **B** with one.
1. **A, NEWYEAR15, a coach session (£100-ish price):** checkout, "Have a code?", type `newyear15` in lower case, Apply: "NEWYEAR15 applied: 15% off", the breakdown shows the session price, "Promo discount (NEWYEAR15)" -15%, and a total 15% lower; **before paying**. Remove: back to full price. Apply again and pay with a Stripe test card.
2. **The money (Sharetribe Console and Stripe dashboard):** the transaction's payin is 85% of the price, payout 80%. The Stripe test payment is the discounted amount.
3. **Order page and email:** the client's order page shows the discount line and the lower total; the "You're booked" email shows "Session price", "Promo discount (NEWYEAR15)" and "Total paid". **The coach's order page shows the full price and the usual commission**, with no discount.
4. **`list` in Render Shell:** NEWYEAR15 shows 1 paid (about a minute after the booking is accepted), counter 1.
5. **Refusals:** A, same code again: "You've already used this code." B, either code: "This code is for your first session only." `zzzz`: "That code isn't valid." Eight wrong codes in a row: "Too many tries". `deactivate NEWYEAR15` then apply: "That code isn't valid."; `activate` it again. After 2027-02-01 Los Angeles midnight: "That code has expired." (or create a code with `--expires` a few minutes ahead to see it).
6. **Money paths on the discounted booking:** cancel more than 48 hours out: the refund is the discounted amount, and after about 5 minutes `show NEWYEAR15` lists the use as `released` (so A could use the code again). A late cancel (inside 48 hours): the client is not refunded, the coach is still paid 80% of the full price, and the use stays `paid`. Reschedule: amounts unchanged.
7. **Abandoned booking:** apply a code, click Pay, then leave on the card step and wait 15 minutes: `show` lists the use as `released` within a minute after the payment expires.
8. **Last use:** create a code with `--max-uses 1` and try it with two clients at nearly the same moment: one gets it, the other "That code has been fully used."
9. **Without a code** a booking is exactly as before (price, payout, emails).

**Judgement calls I made (change any):** the attempt limit is in memory, so a Render restart forgives it; a code applied to a client who has a booking *in progress* with it (reserved, unpaid) says "You have a booking in progress with this code. Finish it, or try again in 15 minutes."; a failed look-up of the client's orders counts as "has booked before" (it refuses rather than gives a discount by mistake).

**Not verified:** nothing was run against Sharetribe, Stripe, Postgres or Postmark (they are covered by tests with fakes); the spike is the first real proof. In particular unverified: the Postgres statements against a real database (the row lock and the counts), that Sharetribe accepts `metadata.promo` on the initiate (if it refuses only that, drop the metadata and the code name leaves the order page), and how the new rows look in the real checkout.

**What's next**
- Run the spike and tell me the result.
- Real Live codes at cutover.

---

## HANDOFF — 2026-11-19 (fix: "Other coaches you might like" cards had no image or coach name)

**Branch / PR:** `fallback-card-include-author-images`, one PR against `main`, not merged. My bug, from PR #45.

**What changed**
1. **Cause, as you suspected:** the fallback query asked Sharetribe for the listings but not for their author, their images or the image variants the card uses (and no `include`). So the response held bare listings: the card had nothing to draw an image or "by Coach Name" from, and showed "No image" until you opened a session, which loaded the full listing into the store from elsewhere.
2. **Fix:** the search results and the fallback now build their card query from one function, `listingCardQueryParams(config)` in `src/containers/SearchPage/SearchPage.duck.js` (author and images included, the card's image variants, the card's listing fields). The fallback adds one extra field, `publicData.calendarBookingEnabled`, which it filters on (fields are sparse, so it has to be asked for by name). The main search's query is unchanged, byte for byte (its existing test still passes). If the cards' fields or image sizes change, change that one function and both follow.
3. **Tests** (4 new, in `SearchPage.fallbackCards.test.js`): the fallback query carries the same include, user fields, image fields and limit as the search, plus the booking flag; with an empty store, a fallback card renders its image (the card's own variant, not the "no image" placeholder) and "by Coach Casey" from the fallback response alone; a control that shows what the old response produced (no image, no name). I checked the first two fail when the old query is put back.

**Console steps for you:** none.

**Test steps on Dev** (after deploy; hard-refresh)
1. Search with filters that match fewer than 3 sessions. The "Other coaches you might like" cards show their photo and "by <coach name>" straight away, without opening any session first. Do it in a fresh tab so nothing is cached in the page.
2. Same on phone width.

**Not verified:** not exercised in a browser or on Dev data. The test uses a fake API that returns the author and images only when the query asks for them, which is how the real one behaves, but I have not seen the real response.

**What's next**
- Nothing queued from this fix.

---

## HANDOFF — 2026-11-19 (lived experience: ADHD and Autistic options)

**Branch / PR:** `lived-experience-adhd-autistic`, one PR against `main` (PR #45 had merged), not merged.

**What changed**
1. **Two new lived-experience options, same key on both sides:** `adhd` "ADHD" and `autistic` "Autistic", on the profile field `personality_identifier` and the listing field `identity`. They are in the coach-traits mapping (`server/api/coachTraits/traits.js`), so a coach who picks them has them copied onto their listings, and the cutover reverse backfill reads them back. No translation is needed.
2. **Existing keys unchanged:** `neurodivergent` on the profile and `neurdivergent` (that spelling) on the listing. Only their label changes, to "Neurodivergent". Coaches who already picked it keep it.
3. **No AuDHD option:** a coach who is both picks both; the test covers `adhd` + `autistic` + `neurodivergent` together.
4. **Tests:** 1 new server test (both keys map unchanged in both directions, next to the old key), and the "every profile option has a listing counterpart" test now includes them. Server 902, client unchanged, format check clean.

**Console steps for you (Dev only; Test and Live are logged in `docs/go-live-plan.md`).** Key names are exact; menu names are from memory. **Merge and let Render deploy first**, then do these; if a coach picks a new option before the deploy it is left off their listings (never an error) until the next 60-second pass after it.
1. **User field `personality_identifier`** (label "Lived experience (clients can filter by this)"): add two options, key then label: `adhd` "ADHD", `autistic` "Autistic". Relabel `neurodivergent` from "ADHD / Autism / Neurodivergence" to "Neurodivergent". Do not change its key.
2. **Listing field `identity`** ("Identity & Background"): add the same two options, `adhd` "ADHD", `autistic` "Autistic". Relabel `neurdivergent` (the misspelt key is correct, keep it) to "Neurodivergent". Do not change its key.
3. Do not remove or rename any option key anywhere.

**Test steps on Dev** (after the Console steps; hard-refresh once)
1. **Coach profile settings:** "Lived experience" now lists ADHD, Autistic and Neurodivergent (no AuDHD). Pick ADHD and Autistic, save.
2. **Within about a minute**, filter the marketplace by Identity: ADHD, then Autistic: that coach's published sessions appear under both.
3. **An existing coach who had picked the old option:** their sessions still match the filter "Neurodivergent", which now carries the new label.
4. **Session editor:** still has no identity question (unchanged).

**Not verified:** not exercised in a browser or on Dev data; covered by tests with fakes. The sync handles the new keys exactly like the three added on 2026-11-18, which is the part worth looking at in step 2.

**What's next**
- Nothing queued from this change. Unchanged: align session categories with client support options, at cutover see `docs/go-live-plan.md`.

---

## HANDOFF — 2026-11-19 (gender question comes back: optional, private, on the account page)

**Branch / PR:** added to PR #45 (`onboarding-tidy-search-fallback`, still open), not a new PR: it reverses that PR's own "gender is asked nowhere" rule and the file it changes, `src/util/userFieldPolicy.js`, only exists on that branch.

**What changed**
1. **The gender question ("How do you identify?", user field `identity`, private) is asked again, for coaches and clients, on the Account page** (personal details), optional. It is **still never asked at sign-up**, enforced in code, so it holds whatever Console says. I put it on the account page rather than the profile settings page because private answers can only be saved there: the profile settings page saves public fields only, so a private question on it would silently not save.
2. **Help text under it:** "Optional. Only Revie sees this. It helps us match you with the right coach." It lives in code (`UserField.genderHelpText` in `en.json`); if Console ever has its own help text for the field, Console's wins.
3. **Private and never copied:** stored in `privateData`, so no page shows it to anyone; the public profile page now also refuses any field that is not public, so this holds even if a value ever lands in the wrong place (a test found that gap and it is closed); and the coach-traits sync reads only the public `personality_identifier` (existing test: it never reads this field).
4. **Stored answers are kept:** anyone who answered it before sees their answer selected again. The test that stored answers survive is kept.
5. **Tests** (client 1348, server 901, format check clean): shown on the account form for both user types with its help text; asked at sign-up for neither; private-only, optional, saved back unchanged (the stored-answers test is kept); never shown on the public profile page.

**Console steps for you:** none new. If you have not yet turned **show in sign-up OFF** for `identity` (the gender one), do; the code keeps it out of sign-up either way. Leave **required OFF**. `docs/go-live-plan.md` is updated so Test and Live get the same.

**Test steps on Dev**
1. **Sign up as a client and as a coach** (new emails): no gender question at sign-up for either.
2. **Account page** (Account, personal details) as a coach and as a client: "How do you identify?" with the help text under it, optional (you can save without answering). Answer, save, reload: it stays.
3. **A user who answered gender earlier** (before 2026-11-18): their answer is selected.
4. **Public profile page** (`/u/...`, logged in as someone else) of someone who answered it: not shown.
5. **Listings:** the coach's sessions' identity tags are unchanged by it (it never reaches filters).

**Not verified:** not exercised in a browser or on Dev data; the layout of the help text under the dropdown is the stock one.

---

## HANDOFF — 2026-11-18 (onboarding tidy, second pass: lighter client sign-up, no gender question, private client answers, search never empty, field clean-up)

**Branch / PR:** `onboarding-tidy-search-fallback`, one PR against `main`, not merged. Field reference: `docs/onboarding-fields.md` (updated; the session categories "How do you want to grow?" are now listed next to the client support options at the end, with a first alignment table).

**What changed**
1. **Client sign-up is now: account type, first name, last name, email, password, age check, terms.** Five client-only questions (previous experience, support, intent, budget, other details) leave sign-up through Console flags (below); `location` leaves it through code, because Console can only switch a field for everyone and coaches are still asked it. Fields and stored answers are kept; clients can answer them later on their profile or account page. **Location is required of coaches in code**, at sign-up and on the profile (same mechanism as the other coach traits, now also applied to the sign-up and Google confirm forms).
2. **(Reversed on 2026-11-19, see the entry above: gender is back on the account page.) Gender ("How do you identify?", the private `identity`) is asked nowhere**: not at sign-up, not on the profile, not on the account page, for coaches or clients. Done in code (`src/util/userFieldPolicy.js`), so it holds even if Console still has it on. Stored answers are kept: they still load into the account form and are saved back unchanged (a test covers that). The public listing `identity` tags are a different thing and untouched.
3. **A client's `support`, `work` and `client_wants` never show on their public profile page** (code, same file). Still asked, still stored.
4. **Search never ends on an empty page.** If a search finds fewer than 3 sessions, the matches show first, then a section "Other coaches you might like" with "Only a few coaches match that right now. Here are others you might like." and up to 6 other published, bookable sessions (bookable = the coach has calendar booking switched on for the session), never repeating a match. Works in the map and grid layouts. With zero matches the "couldn't find any listings" sentence is replaced by this (the "Reset filters" button stays); if there are no other sessions to offer, the old message stays.
5. **New options, same keys on both sides, mapped in `server/api/coachTraits/traits.js`** (with tests): identity `perimenopause`, `disabled`, `caregiver`; location `australia-nz`. `emcc` added to certifications needs no code.
6. **`sociallink` left as long text, on purpose:** Console's short text is capped at 70 characters by the stock input, and a coach who already has a longer profile link would be unable to save their profile until they shortened it. I also could not confirm Console lets a field's type be edited. Cosmetic gain, real risk, so no.
7. **Tests:** 28 client, 1 server, all new; both suites and the format check are clean (client 1342, server 901).

**Judgement calls for you**
- **Option labels:** I wrote "First generation" on both sides (your wording); "First-generation" is the more usual spelling if you prefer it. I also capitalised three labels you did not list, so the two sides match: "Chronic illness" (both sides), "Expat / immigrant" (profile side), and removed a stray trailing space from the listing's neurodivergent label.
- **The new profile label shows publicly.** Console has one label per field, so "Lived experience (clients can filter by this)" is also the heading on the coach's public profile page. The parenthetical reads oddly there. Say if you want a shorter public label and I will split them in code.
- **Console's `required` is turned off for `location`**, so a client is not forced to answer it on their profile; coaches are required in code. Same for the four other client questions, otherwise a client could not save their account page without answering them.

**Live may be exposing client answers right now.** Live runs Sharetribe's hosted frontend, which has no code rule, so unless Live's Console has "show on profile page" off for `support`, `work` and `client_wants`, those three are public on client profiles today. Worth checking in Live's Console now (I have no access to Live); I did not touch it.

**Console steps for you (Dev only; Test and Live are logged in `docs/go-live-plan.md`).** Users, user fields. Key names and option keys are exact; menu names are from memory. If you already did yesterday's steps 2 and 3 (certifications, othercerts, gender, display name off sign-up), skip those lines. **Merge the PR and let Render deploy first** (see order note below).

*A. User fields: sign-up and required.* "Show in sign-up" and "Required" are the two switches per field.
1. `previous_experience`, `support`, `intent`, `budget`: turn **show in sign-up OFF** and **required OFF**.
2. `other_details`, `identity` (the gender one, label "How do you identify?"), and if not yet done `certifications`, `othercerts`: **show in sign-up OFF**.
3. `location`: **required OFF**; leave **show in sign-up ON** (the code hides it from clients, and still asks coaches).
4. Leave `ageverification` as it is.
5. Optional, belt and braces (the code already does this): `support`, `work`, `client_wants`: turn the "show on profile page" switch OFF.

*B. User fields: options and labels.*
6. `location`: add an option, key `australia-nz`, label "Australia & New Zealand".
7. `personality_identifier`: change the field label from "More about me..." to "Lived experience (clients can filter by this)". Add three options, key then label: `perimenopause` "Perimenopause / menopause", `disabled` "Disabled", `caregiver` "Caregiver". Relabel `chronic-illness` to "Chronic illness", `immigrant` to "Expat / immigrant", `first-generation` to "First generation". Do not change any key.
8. `certifications`: add an option, key `emcc`, label "EMCC accredited coach".

*C. Listing fields (the Listings section, not Users).*
9. `coachlocation`: add an option, key `australia-nz`, label "Australia & New Zealand".
10. `identity` ("Identity & Background"): add three options, same keys as the profile side: `perimenopause` "Perimenopause / menopause", `disabled` "Disabled", `caregiver` "Caregiver". Relabel `single-parent` to "Single parent" (it is "Single Parent" now), `chronically-ill` to "Chronic illness", and `first-gen` stays "First generation". Remove the trailing space after "ADHD / Autism / Neurodivergence" on `neurdivergent`.
11. `communication_style`: relabel to "Direct", "Empathetic", "Analytical", "Supportive", "Challenging", "Intuitive" (keys unchanged: `direct`, `empathetic`, `analytical`, `supportive`, `challenging`, `intuitive`).
12. `structure`: relabel `highly-structured` to "Highly structured", `flexible` to "Flexible / adaptive", `client-led` to "Led by you" (it says "entirely led by you" now).
13. Do not remove or rename any option key anywhere.

**Order:** merge and deploy first, then B6, B7 and C9, C10. If a coach picks a new option in the window between adding it and the deploy, that option is left off their listings (never an error) until the next 60-second pass after the deploy.

**Test steps on Dev** (after the Console steps; hard-refresh once). Dev has only a few sessions, so for step 6 note how many there are.
1. **Client sign-up** with a new email: only account type, first name, last name, email, password, age check, terms. No location, gender, previous experience, growth goals, readiness, budget or "anything else". Sign up and verify. On that client's profile settings the optional questions are there; saving without answering them works.
2. **Coach sign-up** with a new email: the same plus location, and location cannot be left empty. No certifications, other certifications or gender. After that, the coach's profile settings has no gender question (it is on the account page, see the 2026-11-19 entry); it has "Lived experience (clients can filter by this)" with the three new options, "Australia & New Zealand" under location, and "EMCC accredited coach" under certifications.
3. **A client with support, work and ideal-coach answers:** open their public profile page (`/u/...`, logged in as someone else): none of the three show, but your own profile settings still has your answers.
4. **Account page of a user who had answered gender before** (Account, personal details): superseded by the 2026-11-19 entry, where the question is back and their answer is still selected.
5. **New options end to end:** as a coach choose "Australia & New Zealand" and the three new identity options and save. Within about a minute filter the marketplace by them: that coach's published sessions appear, and the filter labels read as in step C (capitalised).
6. **Search with few matches:** pick filters that match one or two sessions. You see them first, then "Other coaches you might like" with the sentence from item 4, other sessions below, none repeated and only ones with calendar booking on. Try phone width too.
7. **Search with no match:** filters that match nothing show no "couldn't find any listings" sentence, just "Reset filters" and the other sessions. A broad search (3 or more matches) shows no extra section.
8. **Session editor:** the structure choices read "Highly structured", "Flexible / adaptive", "Led by you".

**Not verified:** nothing was exercised in a browser or against Dev data (the private marketplace needs a login); all of it is covered by tests with fakes and by reading Dev's real config. Specifically unverified: Console's exact menu and switch names; that Console will let `required` be turned off on a field while a coach-only requirement lives in code (it should); how the other-sessions section looks on your real listing cards; whether the 24 newest sessions always include enough bookable ones on a bigger marketplace (fine at Dev's size; it is one number to raise in `SearchPage.duck.js` if not). Live's fields, labels and options were not checked.

**What's next**
- Align session categories with the client support options (table at the end of `docs/onboarding-fields.md`), when the matching quiz is built.
- Still left alone on purpose: photo fallback, pricing/`startTimeInterval`, folding the age check into terms.
- At cutover: the new item in `docs/go-live-plan.md`. Check Live's "show on profile page" for the three client fields before that.

---

## HANDOFF — 2026-11-18 (coach onboarding: traits asked once on the profile, copied to listings; slimmer coach sign-up)

**Branch / PR:** `coach-traits-sync`, one PR against `main`, not merged. Field reference for the whole onboarding: `docs/onboarding-fields.md`.

**What changed**
1. **A coach's language, location, identity tags and communication style are asked once, on the profile, and copied onto every one of their session listings by the server**, because search can only filter on listing data. Mapping: `personality_identifier`→`identity`, `languages`→`language`, `location`→`coachlocation`, new `communication_style`→`communication_style`. Public fields only; the private gender `identity` is never read. Option keys that differ (5 for identity, 3 for location) are translated in code, nothing renamed in Console. An empty profile value never clears a listing value. Code: `server/api/coachTraits/`.
2. **Three triggers, one function:** saving the profile (coaches only) calls `POST /api/coach-traits/sync-me` so listings update in seconds; a loop every 60 seconds covers every published listing (so publishing a session fills it in, and anything the first trigger missed), calendar connected or not; and `scripts/coach-traits-backfill.js` for everyone at once.
3. **The session editor no longer asks the four** and its Details save no longer sends them (the stock code would have written `null` over them on every save). `structure` stays per session. The wizard also stops treating them as required for the Details tab to count as complete: the server only fills published listings, so a Console "required" flag would have kept a new session stuck on Details.
4. **The four profile fields are required for coaches** (in code; Console's required flag would hit clients too). The coach setup card gets a third row, "Finish your profile" (button to the profile, ticked when all four are answered). A coach with any missing is "not finished", but a session that is already bookable stays bookable: the card then says "Clients can book this session, but can't find it yet". In an environment where none of the four user fields exist, the row does not appear.
5. **Coach sign-up slimmed** (Console only, steps below): name, email, password, location, age check, terms. Certifications, other certifications and gender identity move to the profile. Display name leaves sign-up; Sharetribe is documented to show "First L." instead.
6. **Reverse backfill for cutover** (listing values into EMPTY profile fields; never overwrites an answer; a location that a coach's listings disagree on is left and reported).
7. **A bug from my outcomes PR, fixed here:** Console shows a short-text field in the page's Details list by default, so each outcome appeared twice on the session page (the numbered list and again as "Outcome 1: ..."). `CustomListingFields.js` now leaves them out of that list; no Console setting needed. My earlier HANDOFF told you to avoid "show as detail", which was wrong, since it is on by default.
8. **Tests:** 27 client, 31 server, all new; both suites and the format check are clean.

**Console steps for you (Dev only; I did not use flex-cli: its `assets pull` hung earlier, and a push replaces the whole asset set, so I did not want to risk it).** Nothing on Test or Live; they are logged in `docs/go-live-plan.md`. The Console menu names below are from memory, so use the same screens where you added the outcome fields; the key names are exact.
1. **Add a user field.** Key `communication_style`. Label "My communication style..." (matches "More about me..."). Type multiple choice. Scope public. Applies to the user type "I'm a coach looking for clients" only. Not in sign-up. Not required. Options, key then label: `direct` Direct, `empathetic` Empathetic, `analytical` Analytical, `supportive` Supportive, `challenging` Challenging, `intuitive` Intuitive. Keys must be exactly these, they match the listing field.
2. **Take three user fields out of sign-up** (turn off "show in sign-up", leave everything else): `certifications` ("Your certifications"), `othercerts` ("Other diplomas / certifications"), `identity` ("How do you identify?").
3. **User type "I'm a coach looking for clients": turn off display name in sign-up.**
4. **Make four listing fields optional** (turn "required" off, leave their filter settings alone): `identity`, `communication_style`, `language`, `coachlocation`. The code already ignores their required flag, so this is only to keep Console telling the truth.
5. **Nothing to change on the profile fields' required flags.** `location` stays required at sign-up (everyone); `personality_identifier`, `languages` and `communication_style` stay optional in Console because clients share them. Coaches are required in code.
6. Code works in any order, but do 1 before testing the profile: until the field exists it is not asked and not counted.

**Render Shell commands (Dev service), after the PR is merged and deployed.** Each needs one of `--dry-run` or `--apply`; there is no default, so it cannot write by accident. The output is user and listing ids and option keys only.
```
node scripts/coach-traits-backfill.js reverse --dry-run
node scripts/coach-traits-backfill.js reverse --apply
node scripts/coach-traits-backfill.js forward --dry-run
node scripts/coach-traits-backfill.js forward --apply
```
`reverse` first: it fills coaches' empty profile answers from what their listings already say (this is the cutover rehearsal on Dev data). Read the dry run before each apply. `forward` then copies profile answers onto listings; once `reverse` has run it should mostly report nothing to change. Both are safe to run again.

**Test steps on Dev** (after the Console steps; hard-refresh once)
1. **Sign up as a new coach** (new email): the form has account type, name, email, password, location, age check, terms. No display name, certifications, gender. After verifying, the name shows as "First L." on the profile and the session page. *If it shows something else, tell me: that is the one thing I could not check (every existing Dev user has a display name).*
2. **Setup card:** open one of that coach's sessions: three rows (Connect your calendar, Add payout details, Finish your profile).
3. **Profile settings:** the four questions are there ("More about me...", languages, location, "My communication style...") plus certifications, gender, pronouns. Leave one empty: Save stays disabled. Answer all four and save.
4. **Within a few seconds**, search the marketplace filtering by that coach's language and location: their published sessions appear. The card's third row is ticked after a refresh.
5. **New session:** the Details tab no longer has identity, language, location or communication style; you can complete Details and publish without them. After about a minute the session shows up in filters.
6. **Edit an existing session** (change the description, save): it must still appear in the filters, which proves the save did not blank the traits.
7. **A coach whose profile is empty but whose session is already bookable:** the card reads "Clients can book this session, but can't find it yet" with the profile row; a client can still book it.
8. **Session page:** the outcomes appear once, as the numbered list, not also as "Outcome 1: ..." in the details.
9. **Client sign-up and profile are unchanged**, and clients can save a profile without answering those four.
10. Run the four backfill commands above.

**Not verified:** nothing was exercised in a browser or against Dev data (the private marketplace needs a login): the sync is covered by tests with a fake Sharetribe, and by reading Dev's real config. In particular unverified: the "First L." default, how long Sharetribe's search index takes to reflect a listing update, and Console's exact menu names. Live's user fields were not checked at all.

**What's next**
- Session page redesign: show `focusareas` as "tools"; the four traits still appear in the listing Details list as before.
- Left alone on purpose: photo fallback, pricing/`startTimeInterval`, folding the age check into terms.
- At cutover: the order is in `docs/go-live-plan.md`.

---

## HANDOFF — 2026-11-18 (session outcomes: three short fields replace the free-text "walk away with")

**Branch / PR:** `session-outcomes-fields`, one PR against `main`, not merged. Rebased on `main` after PR #42 merged; the only conflict was this file, resolved by keeping both entries.

**What the "old field" turned out to be.** There is no field called "You'll walk away with" anywhere: not in the repo, not in Dev's hosted listing fields (`identity`, `communication_style`, `structure`, `language`, `coachlocation`, `pre_work`), and not in a hosted translation. On Live, coaches wrote it inside the **listing description**. So nothing was replaced or removed: the description stays as it is and stays required, and there is **no fallback**. You move the Live text by hand.

**What changed**
1. **Session editor (Details tab):** one block with Outcome 1 (required), Outcome 2 and Outcome 3 (optional), each at most 90 characters, with a live "34 / 90" count (it turns amber from 80), the help text "What will your client leave with? Be specific. One line each." and your three examples listed underneath as a plain list, not as placeholders (the inputs are empty with no placeholder). The block appears where `outcome_1` sits in Console's field order and only if `outcome_1` exists for the listing type.
2. **Session page:** a plain numbered list (1-2-3) under "You'll walk away with", straight after the description, in both page layouts. Shown only when outcome 1 has text; otherwise the section is not there at all. A blank outcome 2 or 3 is skipped so the numbering never has a gap.
3. **Where it lives:** listing `publicData.outcome_1`, `outcome_2`, `outcome_3`. New files: `src/util/sessionOutcomes.js` (limit, required check, what to show), `src/components/SessionOutcomes/` (editor block and page section). Small edits: `EditListingDetailsForm.js`, `ListingPageCarousel.js`, `ListingPageCoverPhoto.js`, 11 strings in `en.json`.
4. **Tests (16 new):** outcome 1 required (empty, missing, spaces only), the 90-character limit (90 saves, 91 is refused, both as a validator and in the form), the live count, the examples are not placeholders, the page list is numbered and hidden without outcome 1, and the old description is never used as a fallback.

**Console changes you need to make: none more on Dev.** I read Dev's hosted `listing-fields.json` just now: `outcome_1`, `outcome_2`, `outcome_3` exist as `shortText`, public, labels "Outcome 1/2/3", `outcome_1` has `saveConfig.required: true`, none is a search filter. That is exactly what the code expects. Notes:
- **The 90-character limit cannot be set in Console** (it has no length setting for `shortText`), so the code enforces it. Until this is deployed to Render, the stock editor caps these fields at 70 characters.
- Do **not** turn on "show on listing page" / "detail" for them in Console: the page section already shows them and you would get them twice.
- **Existing sessions** have no outcome 1, so the first save of their Details tab will ask for it (Console's required flag already does this). Their pages simply show no outcomes section until then.
- **Test and Live:** untouched. At cutover, add the same three fields there (logged in `docs/go-live-plan.md`).

**Test steps on Dev** (after merging and Render redeploying; hard-refresh once)
1. Log in as a coach, open a session, go to its Details tab. You should see the Outcome 1-3 block with the help text and three examples, and empty inputs.
2. Type into Outcome 1: the count goes up as you type. Keep typing: it stops at 90. Paste a 150-character line: it is cut to 90.
3. Leave Outcome 1 empty and save: "Add at least one outcome." and no save. The description is still required too.
4. Fill Outcome 1 only, save, open the session page: a section "You'll walk away with" with one numbered line, under the description.
5. Add Outcomes 2 and 3 (try clearing 2 and keeping 3 to see the list close up as 1, 2). Check both page layouts if you use both.
6. Open a session that has no outcomes: no section, nothing blank in its place, description unchanged.
7. Phone width: the count and examples should not overflow.

**Not verified:** I have not looked at it in a browser (the private Dev marketplace needs a login), so spacing and colours are untested; only the tests and the config read above back it. The numbered list is deliberately plain until the session page redesign.

**What's next**
- Session page redesign picks up `outcomesOf()` from `src/util/sessionOutcomes.js` for the designed layout.
- At cutover: create the three fields in Test and Live, and move Live's description text by hand.

---

## HANDOFF — 2026-11-18 (60-hour reminder, "Add to calendar" link, Postmark switched on in render.yaml)

**Branch / PR:** `reminder-60h-calendar-link`, one PR against `main`, not merged.

**What changed**
1. **60-hour reminder to clients** (`session-reminder-60h-client`): "Your session with {coach} is on {date}, {time} ({zone})." + "Free to cancel or move until {free-until in the client's zone with its name}. After that, it's charged in full." + one "See your booking" button. Queued with "You're booked", due 60 hours before the start, once per booking and start time; none for a booking made inside 60 hours; follows a reschedule (none if the new time's 60-hour mark has passed); never sent for a cancelled, declined, expired, late-cancelled or refunded transaction, nor if the session moved or the free window has closed. Sentry: `postmark-reminder-60h-failed`. Values printed with `{{.}}` and covered by the scoping test.
2. **"Add to calendar"** replaces "Add to Outlook" in "You're booked": a Revie link, `/api/nylas/calendar/<token>/revie-session.ics`, serving the same `.ics` as the attachment (kept). Unguessable per-booking token (24 random bytes, new table `nylas_calendar_links`, created automatically on deploy); 404 once the booking is cancelled or 7 days after the session; after a reschedule it serves the new time with the same UID and a higher SEQUENCE. Help lines: "Using Google Calendar? It's already there." / "Apple Calendar or Outlook? Tap Add to calendar."
3. **`render.yaml`: `POSTMARK_SENDING_ENABLED` is now `"true"`** (a Blueprint sync had reset it to `"false"` and silently stopped all emails). No other env var touched.

**For Regan, in this order**
1. Merge; Render redeploys (the new table is created on boot).
2. In the Render Shell of the Dev service:
   `node scripts/postmark-create-templates.js --dry-run`
   then `node scripts/postmark-create-templates.js --overwrite`
   **`--overwrite` is needed**: the "You're booked" template changed (button and help lines), and `--overwrite` also creates the new 60-hour template. It replaces all five templates with the repo's wording; any hand edits in Postmark are lost. (Without `--overwrite` only the new 60-hour template would be created and "You're booked" would keep the Add to Outlook button, which would now be blank.)
3. Check `POSTMARK_SENDING_ENABLED` shows `true` in the Render dashboard after the deploy.
4. **Test, 60-hour reminder:** book a session about **61 hours** out. "You're booked" arrives at once; the 60-hour email should arrive about an hour later (within a sweeper minute of the mark): date and time in your zone, the free-until line, one button. Booking inside 60 hours must send no 60-hour email.
5. **Test, Add to calendar:** on an iPhone, open "You're booked" and tap **Add to calendar**; the event sheet should open with the title, time and Meet link; add it. Also try the attached file.
6. **Test, reschedule:** reschedule that session (3+ days out), then tap the **same** Add to calendar link in the old email: it should show the **new** time. Add it: the calendar should update the existing event rather than add a second (Apple Calendar normally does; not guaranteed everywhere). The old 60-hour email should not arrive; a new one follows the new time if its mark is still ahead.
7. Cancel the session, then tap the link again: it should say "Not found".

**Not verified:** nothing sent through Postmark (no token here), so the new template is verified against the scoping stand-in only; the iPhone and calendar-update behaviour is untested.

---

## HANDOFF — 2026-11-17 (booked email blanks fixed; release-7 on Dev)

**Branch / PR:** `booked-email-fixes-release-7`, one PR against `main`, not merged. Release-7 is already pushed to Dev (below), not Test or Live.

**1. Why "Total paid:" and "Free to cancel or move until ." were blank.** Not missing data (the model had both). Postmark's template engine looks a variable up *inside* `{{#name}}...{{/name}}` in the section's own value, so `{{#hasTotalPaid}}Total paid: {{totalPaid}}{{/hasTotalPaid}}` printed the label and nothing else (Postmark's docs: "variables resolve within the section's own object scope"; a scalar is printed with `{{.}}`). I could not run Postmark to see it; the fit with the evidence is exact: the two blanks were the only values inside sections, while everything outside a section printed. **The same flaw hit the Meet and Outlook buttons** (the link inside `{{#hasMeetLink}}`), in the booked, reminder and reschedule emails: their links were likely empty too. Fixed in all templates; the catch-up path uses the same code, so it was never different.
- New form: `{{#totalPaid}}Total paid: {{.}}{{/totalPaid}}`, `{{#freeUntilOpen}}Free to cancel or move until {{.}}...{{/freeUntilOpen}}`, `{{#meetLink}}`, `{{#outlookCalendarUrl}}`, `{{#timeZoneNote}}`. Total paid comes from the transaction's payin total and currency; free-until is the session start minus 48 hours in the client's zone with the zone name.
- A value that cannot be worked out: the email still goes and Sentry gets `postmark-confirmation-missing-field` (booking id and the field names), once per email.
- **Sentry "for template undefined":** every send in the code passes the alias (tests assert it); I could not find the path that sent none, so a send with no alias now fails loudly ("called without a templateAlias" / "no Postmark template for a <kind> email to the <recipient>"), the failure message names the alias, and the Sentry event carries `templateAlias`.
- **"UK time"** replaces "United Kingdom Time" in all emails and on the page ("Pacific Time", "Eastern Time" unchanged).

**2. Release-7 (Dev only).** `ext/transaction-processes/default-booking/process.edn` no longer has `:notification/booking-operator-accepted-request-to-customer`; the graph is otherwise release-6's. Pushed to Dev as **version 8, alias `release-7`** (flex-cli warns the template `booking-accepted-request` is now unused: expected). The three enabled Dev listings (Test 2, Test Session 1, Test Session) were moved and re-stamped; the reconcile loop reports them `unchanged`. `render.yaml` now sets `BOOKING_PROCESS_ALIAS=default-booking/release-7`. Test and Live are untouched.

**For Regan, in this order**
1. **Merge this PR.** Render redeploys.
2. **Update the Postmark templates** (the blanks are in the templates, so the code fix alone changes nothing). In the Render Shell of the Dev service (the token is already in its environment):
   `node scripts/postmark-create-templates.js --dry-run` then `node scripts/postmark-create-templates.js --overwrite`
   `--overwrite` replaces all four templates (booked, reminder, reschedule x2) with the repo's wording, which is what is needed since the reminder and reschedule templates had the same flaw; any wording you edited by hand in Postmark is replaced.
3. **Render environment:** set `BOOKING_PROCESS_ALIAS` to `default-booking/release-7` (it is the value in `render.yaml` too; if the Dev service holds its own value, change it there).
4. **Test (book 3+ days out as a Gmail client, on a Dev listing):** you should get **one** booked email (Revie's), with: "Total paid: $…" filled in; "Free to cancel or move until <a date and time> (<your zone>)"; a working Join on Google Meet button; Add to Outlook; the attached calendar file. There must be no second "booked" email from Sharetribe. (Bookings made before step 3, or on release-6, still send the old one as well; that is expected.) Then reschedule and check the moved email and calendar. If Sentry shows `postmark-confirmation-missing-field`, send me the booking.

**Not verified:** nothing has been sent through Postmark from here (no token), so the template fix is verified against a stand-in for Postmark's scoping rule, not Postmark itself; `--dry-run` is Postmark's own validation.

---

## HANDOFF — 2026-11-17 (the client's "You're booked" email, via Postmark)

**Branch / PR:** `booking-confirmed-email`, one PR against `main`, not merged. **PR 2 (release-7, stopping Sharetribe's booked email to the client) is deliberately not built: it waits for Regan's test of this one.**

**What changed**
- New template `booking-confirmed-client`: "You're booked", the session, coach, date and time in the client's timezone (friendly name), length, Meet link, "Add to Outlook", "Using Google Calendar? It's already there.", "Total paid", and the free-until line; an `.ics` is attached (stable UID, Meet link and booking link inside). No "Add to Google Calendar".
- Queued once per booking right after the booking is confirmed; waits up to 10 minutes for the Meet link (without using a retry); sent any time until the session starts.
- The client's reschedule email now carries the moved `.ics` (same UID, SEQUENCE + 1) and the new free-until line.
- Friendly timezone names ("Pacific Time") in all session emails (was "GMT-8").
- The client's 24-hour reminder is skipped if their booked email went out under 2 hours before it was due.
- Sentry: `postmark-confirmation-failed`, `-missed`, `-overdue`, `-not-queued`.

**Steps for Regan (in this order)**
1. Merge, then create the template (create-only; the others are left alone): `op run --env-file=.env -- node scripts/postmark-create-templates.js --dry-run` first (Postmark's own validator; I could not run it, I have no Postmark token), then without `--dry-run`.
2. Make sure `POSTMARK_SENDING_ENABLED=true` and the token are set on the Render Dev service.
3. Book as a Google client and as an Apple or Outlook one. Check: Meet link, `.ics` imports, "free until", total paid, and that your Google calendar shows no duplicate. Then reschedule and check the calendar moves.
4. Tell me how it went; then I build PR 2.

**Not verified:** nothing has been sent through Postmark (no token here); the template has not been through Postmark's validator (it uses plain `{{#section}}` blocks only); how Apple Calendar and Outlook treat the updated file in practice.

---

## HANDOFF — 2026-11-17 (availability leaves out times Sharetribe holds)

**Branch / PR:** `availability-sharetribe-filter`, one PR against `main`, not merged.

**What changed:** `GET /api/nylas/availability` now keeps a Nylas slot only if it fits inside one of Sharetribe's own time slots for the listing (one `timeslots.query` call, cached 15 s, merged across day boundaries). A slot held in Sharetribe but free in the calendar (late-cancelled sessions, the coach-deletion wait, a client mid-checkout, old release-5 reschedules) is no longer offered. If Sharetribe cannot be asked, or answers nothing useful, every Nylas slot is shown and the friendly 409 from #38 is the backstop. Late-cancelled slots staying blocked is accepted (the coach is paid).

**Tests:** a slot held in Sharetribe but free in Nylas is not shown; a normal free slot is; one Sharetribe call per request; fails open on errors, empty answers and paged answers; cache sharing; midnight-spanning sessions; partial overlaps.

**Not verified live:** I could not call `timeslots.query` against Dev: the Integration API has no time slots call and the Marketplace API refuses an anonymous caller on this private marketplace. The shape (`timeslot` resources with `start`/`end`) comes from Sharetribe's documentation and the template's own use. **After it deploys, check it:** open a coach's listing and look in Render for `availability for listing ... left out` (listing `6af4acb6` should hide Nov 17 17:30 while transaction `6af4b535` holds it) and for `nylas-timeslots-failed` in Sentry. If a calendar ever looks emptier than it should, that log line is the first place to look.

---

## HANDOFF — 2026-11-17 (Sentry triage: REVIE-PLATFORM-6 and -8)

**Branch / PR:** `sentry-triage-429-409`, one PR against `main`, not merged.

**REVIE-PLATFORM-6 (429 on the event update after a booking).** Cause: right after a booking is made we update the calendar event with the client's name and their session link (Nylas cannot take either per booking: its configuration is shared and has no templating). That update hit a rate limit (429) four times, and it is also the call that made Google send each client a duplicate "Updated invitation". The booking was never affected (the failure was caught and reported). Fixed: the update is silent (`notify_participants=false`), sends only the description, and retries a 429 twice (0.8 s, 2 s); a failure is still reported and never breaks the booking. A real reschedule still notifies the guest once.

**REVIE-PLATFORM-8 (409 on the checkout price check, Test Session 1, Nov 12 20:09:39 UTC).** What the data shows: that listing's transactions at the time were few, and the successful booking a minute later (20:09:59) was on a *different* listing (Test Session), so the "a minute before a successful booking" link is a coincidence. Test Session 1 still holds an accepted booking for **Nov 17, 17:30-18:00** from Nov 11 (transaction `6af4b535`). If its calendar event was deleted before the matching fix, Nylas shows that slot free while Sharetribe refuses it: consistent with a 409, not proven (the slot tried is not in the log, and I cannot read the bookings table). Other causes of the same mismatch are listed in `docs/tech-constraints.md` (late-cancelled sessions keep their slot held by design; the five-minute wait; two clients at once; old release-5 reschedules). Fixed on the page: any 409 on the price check or the real request now says "That time was just taken. Please pick another." with a link to the listing page, which loads the times afresh with nothing picked; the extra "Failed to fetch breakdown information" line is gone for this case.

**Not done, worth deciding:** leaving out of the availability endpoint any slot Sharetribe still holds (would remove the whole class). **For Regan:** if `6af4b535` is a leftover test booking whose event is gone, cancel it in Console to free Nov 17 17:30.

**Tests:** one silent description-only update per booking; 429 retried and never breaks the booking (also when it keeps failing); a real reschedule's call carries no notification override; checkout 409 shows the message and link (and not the generic line); the booking form refetches times on every open and starts with none picked.

---

## HANDOFF — 2026-11-17 (reschedule confirm step is now a pop-up)

**Branch / PR:** `reschedule-confirm-modal`, one PR against `main`, not merged. Client side only.

**What changed:** the confirm step is a modal dialog (the template's `Modal`) over the picker instead of a panel that replaces it. Heading "Move your session?", "From: …", "To: … (Pacific Time)", "Confirm new time", and "Cancel", which closes the dialog and leaves the picker as it was. If the new time is under 48 hours away the dialog adds "This new time is less than 48 hours away. Once it's moved, you won't be able to move it again, and cancelling will be charged in full." Clicks on "Confirm new time" are ignored for the first 500 ms after the dialog opens. Kept: one request per confirm, "Moving your session…" (now inside the dialog), the "✓ Moved" note on the card, and every error message (inside the dialog). Removed: "Pick a different time" and the picker's `initialDayKey` (the picker is no longer taken away, so it needs neither).

**Tests:** dialog opens on a time click and sends nothing; only confirm sends, once; Cancel closes it and leaves the picker; the 48-hour line only for a new time under 48 hours (test times are relative to now); the click guard (ignored at once, accepted after 500 ms, restarted each time it opens); every error inside the dialog; the same flow through the real order page.

**Not verified:** how the dialog looks in a browser (it reuses the template's modal styles, the same as the review dialog).

---

## HANDOFF — 2026-11-16 (reported: the reschedule confirm step never appears on revie-dev)

**Branch / PR:** `order-page-reschedule-test`, one PR against `main`, not merged. Adds a test; no product code changed, because none was wrong.

**What was checked (nothing here depends on a guess)**
1. **The live bundle has it.** `revie-dev.onrender.com` serves the confirm step: the strings ("Move your session?", "Confirm new time", "Pick a different time") are in the main bundle, and the component code is in the shared chunk `1841.*.chunk.js` (the TransactionPage chunk itself does not hold it). Reading the minified chunk: clicking a time runs `setPendingSlot(slot)` and nothing else; only the confirm button's `onClick` calls the reschedule request. Deploy for #34 went live at 19:45:07 UTC (new instance started 19:45:00); #35 is live now.
2. **There is only one reschedule UI.** `ManageCalendarBooking` is the only caller of `nylasRescheduleBooking`; the order page (`TransactionPage.js`) renders it once; there is no second component, no Nylas-hosted flow (those links are dead ends for our private configuration) and no older-booking code path.
3. **The real order page does it right.** New test `TransactionPage.reschedule.test.js` renders the real `TransactionPage` as the customer of an accepted calendar booking with the real card and the real slot picker (only the server calls are replaced): clicking a time opens "Move your session?" and sends nothing; the confirm button sends exactly one request; "Pick a different time" returns to the picker.

**What the logs can and cannot say.** After the deploy the client loaded the card (availability, booking-status) and posted a reschedule 4-8 seconds later (19:45:59, 19:46:50 UTC). That is long enough for time click + confirm click, so the log cannot show whether the panel appeared. The duplicate POST seen earlier is gone (fix #33 working).

**Not explained.** Why the confirm panel did not appear for Regan. Open possibilities, none proven: a tab or bundle from before 19:45 UTC (a hard refresh should fix that; a private window should too), or the panel appearing and the second click landing on "Confirm new time" at once (a double click). If it happens again: note the time and booking so it can be matched to the log, and check in DevTools → Network that `1841.d0aabb92...chunk.js` (or the current hash for the latest deploy) is the chunk loaded.

---

## HANDOFF — 2026-11-17 (copy on the "Your session" card)

**Branch / PR:** `session-card-copy`, one PR against `main`, not merged.

**What changed**
1. After a reschedule the "Moved to {time}" line is gone. A success note sits under the session time: "✓ Moved. We've emailed you both and updated your calendars." (Forest, body size). Only right after a reschedule in this visit; gone on reload.
2. The card's time now names the timezone: "Fri, Nov 20, 2:30 – 3:30 PM (Pacific Time)", same naming as the confirm panel (and the confirm panel's From/To use the same compact time range).
3. The 48-hour lock message: "This session is less than 48 hours away, so it can't be moved. You can still cancel, but you'll be charged in full." No mention of messaging the coach (the `coachFirstName` prop is gone). **Other client copy checked:** the only other suggestion of the kind was in the 24-hour reminder email, which said "Need to move it? Open your booking and choose Reschedule", wrong inside 48 hours; it now says the session can't be moved and cancelling is charged in full.

**For Regan:** the reminder email lives in Postmark, so run `op run --env-file=.env -- node scripts/postmark-create-templates.js --overwrite` (Dev) to publish the new wording; without it the old sentence keeps going out. (`--overwrite` replaces any template you edited by hand in Postmark.)

**Tests:** the success note appears only after a reschedule and not on a fresh visit, no "Moved to" line, the zone on the card, the exact strings (no coach, no "message"), the reminder email text. Client 1252 and server 736 passing.

---

## HANDOFF — 2026-11-17 (confirm step on the reschedule picker)

**Branch / PR:** `reschedule-confirm-step`, one PR against `main`, not merged. Client side only.

**What changed:** clicking a time no longer reschedules. The picker is replaced by a panel, "Move your session?", with *From: {current date, start–end}* and *To: {new date, start–end} ({timezone name, e.g. Pacific Time})*, a primary "Confirm new time" and a link "Pick a different time" (back to the picker on the same day). Only the confirm button sends the request, then the existing "Moving your session…" and "Moved to …". Refusals (time gone, 48-hour rule, too soon) show on the panel with the existing messages. Copy in `en.json`; existing Revie components and tokens only.

**Tests:** clicking a time sends no request; confirm sends exactly one; "Pick a different time" goes back to the picker on the same day; each refusal on the panel; timezone naming; all earlier reschedule tests now confirm first.

**Not verified:** in a real browser; `Intl`'s `longGeneric` zone name is used ("Pacific Time"), which every current browser supports and falls back to the long name or the zone id otherwise.

---

## HANDOFF — 2026-11-16 (reschedule showed "Something went wrong" although it worked)

**Branch / PR:** `reschedule-400-fix`, one PR against `main`, not merged.

**Cause (from Render's request log and Sharetribe, not a guess):** the 400 was not a bad request. Each click on a new time reached the server **twice**, ~2.3 s apart. The first `POST /reschedule-booking` returned 200 and **moved the booking** (the transaction shows two `update-booking` transitions and two entries in `metadata.reschedules`, the booking is on the last time tried). The second asked Nylas for the same slot and was refused with `invalid_request_error: The selected timeslot is unavailable` (the first had just taken it); that error is what the page showed. So the booking, the Nylas event and release-6's Sharetribe update all worked; only the message was wrong. Nylas's own error body was in the log already (it prints `nylasError`), but not in Sentry. **Not established:** what sends the second request. A single click calls the handler once, and the delay is a constant 2.27 s from the first request's start, which looks like a resend rather than a person.

**What changed**
- Server: a repeat of a move is a success (`alreadyMoved`, checked before the 48-hour rule), and the Nylas call is shared per transaction and time; Nylas failures go to Sentry as `nylas-reschedule-failed` with Nylas's error type and message and come back as codes.
- Page: one reschedule at a time ("Moving your session…" replaces the picker); messages: "That time isn't available any more. Please pick another." (and the free times load again), "This session has been cancelled.", "This session is being cancelled by the coach. You'll get a full refund." while a coach deletion is in its five-minute wait (Reschedule and Cancel hidden; `booking-status` gains `cancellationPending`).
- Tests for each message, the duplicate handling, the coach wait and the Sentry fields.

**For Regan:** the test transaction `6afb4b88…` is now at Thu Nov 26, 17:00 UTC; the two failures in the log were its second requests. Please retest after the deploy: one click should show "Moved to …" and no error. If an error still appears, the Sentry event `nylas-reschedule-failed` now says why.

**Also:** `POST /api/nylas/cancel-booking` refuses while the coach's deletion is in its wait (409 `being-cancelled-by-coach`: "This session is being cancelled by the coach. You'll get a full refund."), before the `cancelRequestedBy: customer` note is written, so it can never reach the late-cancel path. The page shows the same sentence if it gets that answer.

---

## HANDOFF — 2026-11-16 (guest-copy guard; Dev listings on release-6)

**Branch / PR:** `guest-copy-guard`, one PR against `main`, not merged.

**Dev listings moved to release-6** (not part of the PR): Test 2 (`6af4daab`), Test Session 1 (`6af4acb6`) and Test Session (`6aa17447`), the three enabled calendar listings. Each got `transactionProcessAlias = default-booking/release-6` and its sync signature re-stamped in the same step (outcome `adopted`, only `nylasSyncSignature` written); the reconcile loop reports all three `unchanged`. The other two listings are not calendar listings and were left alone. `render.yaml` now sets `BOOKING_PROCESS_ALIAS=default-booking/release-6`, so new Dev listings start on release-6 once this is merged and the service redeploys (an enabled listing keeps its own alias whatever this says).

**What changed:** a calendar notice can only cancel a booking when it comes from the booking's own coach grant and calendar; the same event id on any other grant (a guest's copy) is ignored and logged. Applied to the stored-id match (SQL now also requires the booking's own grant), the per-grant read-back, the five-minute recheck (reads from the booking's own grant and calendar; a wait naming another is dropped; a wait with no calendar no longer counts as "still deleted") and the backfill (tested: ids stored under their own booking's grant).

**Tests:** guest copy deleted on another connected grant → ignored and logged, nothing scheduled or refunded; coach's own copy → cancelled after five minutes with one refund; wrong calendar, unknown calendar, mis-recorded grant, recheck variants.

**Not verified:** no live deletion on Dev yet. Try: book a session as a client who is also a coach with a connected calendar, delete the event from the *client's* calendar (nothing should happen; Render logs "ignored: it is another grant's copy"), then delete it from the coach's (cancel after 5 minutes).

---

## HANDOFF — 2026-11-12 (release-6: Sharetribe's booking follows a reschedule)

**Branch / PR:** `release-6-update-booking`, one PR against `main`, not merged. Independent of the reschedule-confirmation PR (already merged).

**The experiment (Step B) and its result:** a throwaway version of the process on Dev (alias `timer-spike`, payout timer = booking end + 5 minutes) with `transition/update-booking`. One real booking, moved by the Integration API to end ~21:40 UTC. **The payout fired at 21:45:50 UTC, from the new end.** So the time-triggered payout follows `update-booking`; the sweeper-driven fallback was not needed and not built.

**What changed**
- **Process release-6** (`ext/transaction-processes/default-booking/process.edn`): `transition/update-booking` (operator, accepted → accepted, `:action/update-booking {:type :time}`, no notification). **Pushed to Dev only** as version 7, alias `release-6`. No Dev listing has been moved to it.
- **Server:** `bookingTimeSync.js`. The `booking.rescheduled` handler updates Sharetribe's booking last, after our row, the Activity note and the emails; a failure answers 500 so Nylas redelivers. Sentry tags: `nylas-update-booking-unavailable` (Sharetribe says the new time is taken), `nylas-update-booking-refused` (a release-5-or-earlier transaction, or a wrong state, while the session is still to come), `nylas-booking-time-sync-failed`. A backstop on the sweeper tick re-checks bookings moved in the last 3 days.
- **Client:** the booking graph knows `transition/update-booking` (accepted → accepted). Without that, a transaction whose last transition is update-booking would have an unknown state. It is not listed in the Activity feed (the move already has its own line).
- `integration.applyTransition` now returns the error on a 409 (callers that only read `alreadyApplied` are unaffected). `scripts/dev-listing-test-helper.js` gained `use-release-6`.

**For Regan**
1. To try it on Dev: `op run --env-file=.env -- node scripts/dev-listing-test-helper.js use-release-6 --listing <listing id> --yes` for a test listing, book it, reschedule it (3+ days out), and check the order page breakdown shows the new time. (I did not move any listing.)
2. The timer-test booking (Test Session 1, now `delivered`) still has a Google Calendar event for Nov 17. Delete it from the calendar when convenient: deleting it will fire the loud `nylas-cancel-refused` alert, which is expected for a transaction that has already paid out.
3. At cutover Live must start on release-6: `docs/go-live-plan.md` has the item.

**Not verified:** a real reschedule on a release-6 transaction through the whole path (the experiment used the Integration API directly). Release-5 and earlier bookings are unchanged and report `nylas-update-booking-refused` once when moved.

---

## HANDOFF — 2026-11-13 (reschedule confirmation, Activity entry, 48-hour limit, loud 409)

**Branch / PR:** `reschedule-confirmation`, one PR against `main`, not merged. Independent of the release-6 work (a separate PR).

**What changed**
- After a client reschedules, the "Your session" card says "Moved to Fri, Nov 20, 11:30 AM" at once (the time they picked) and then waits for our database to catch up with Nylas's webhook; the Activity list gets a line "The session was moved to ...", read from `metadata.reschedules` (written by the `booking.rescheduled` handler). Works on every process version.
- A client can no longer reschedule inside 48 hours of the session's real start (our database's time): rejected by the server (409 `reschedule-too-late`) and the Reschedule button is disabled with: "This session is less than 48 hours away, so it can't be moved. You can still cancel (charged in full), or message {coach first name} to ask." The new time must still have the listing's normal booking notice (24 hours by default), now checked on the server too. Coaches moving the event in their calendar are not limited.
- A cancel refused by Sharetribe (409) when the transaction is not actually cancelled is reported to Sentry as `nylas-cancel-refused` instead of "already cancelled".

**Tests:** 49 hours allowed / 47 hours rejected on the server and disabled in the UI; coach reschedule inside 48 hours still applied; banner, feed lines, notice, loud 409.

**Not verified:** none of this has run against Dev with a real reschedule yet. Try: book, reschedule from 3+ days out (banner appears, Activity list shows the move), then check a session under 48 hours away shows the locked card.

**Next:** release-6 (Sharetribe's booking follows the reschedule), after the Dev payout-timer test, which is waiting on a booking on the `timer-spike` listing.

---

## HANDOFF — 2026-11-13 (coach-delete retest failed: event matching)

**Branch / PR:** `fix-event-match`, one PR against `main`, not merged.

**What was established (from Render's logs, Nylas and Sharetribe; I could not read Postgres: access to its credentials was blocked, so the table contents below are inferred, not seen)**
- Booking `d4778950…` was created at 20:10:03 UTC and its calendar event, `jp2g3vc1e6…`, is **now `cancelled` in Google/Nylas** (last changed 20:14:15 UTC, matching the `event.updated` notice at 20:14:12). Nylas's own record of the booking names that same event id, so the event really was deleted and Nylas really did tell us.
- Every notice reached our handler (signature valid, answered 200 in about 25 ms) and **returned "not handled" without a log line**, because the handler logged only when it acted. So the notice did not match a stored booking (or matched one it ignored): the handler had no way to tell us which.
- The booking was **not** listed by the event-id backfill at 20:11 and 20:13, which means a row for it existed in `nylas_booking_events` (the backfill lists only bookings with no row). So an id *was* stored, and it still did not match what Nylas put in the notices. The only other time matching has worked (Nov 11 19:48) was for a booking whose id had been read back from Nylas by the backfill, not captured at creation. So **the id captured from the creation response is the suspect**; this is the likeliest explanation, not a proven one. The deploys at 20:10:31 and 20:12:45 did not drop anything: the booking's event row had been written before the first deletion notice, and the release-5 move changed no ids.
- The two other facts I could confirm: the event description was written through the creation-time id (so that id is a real event id), and Nylas's list-events call can show a deleted event as still `confirmed` for minutes while a direct lookup says `cancelled`.

**What changed**
1. **The id Nylas itself uses is now what we match on.** Booking notices carry `booking_info.event_id`; it is stored as verified on `booking.created` and `booking.rescheduled`. The backfill now reads back and verifies *every* upcoming booking whose id is missing or unverified (not just missing ones) and stores Nylas's answer, so a wrong creation-time id is corrected within minutes. A verified id is never overwritten by an unverified one.
2. **A deletion that matches nothing is no longer dropped.** It reads back that grant's upcoming bookings from Nylas (at most every 30 seconds), corrects what is stored and matches. It never looks at another grant's bookings (the same Google event id appears in every guest's copy, so that would let a guest's deletion cancel the organiser's session).
3. **Logs** (info level, short ids, no personal data): `calendar event matched booking <id>, cancel scheduled for HH:MM UTC`; `calendar event did not match any booking (<trigger>, grant <id>, event <id>)` for deletions and cancellations only; `... matched booking <id>, but it is <status>: nothing to do`.
4. **The backfill log spam.** Booking `01c80d5b…` has no event on Nylas's side, so it failed every tick and its one-hour pause lived in memory, which every deploy wiped. It is now tried three times, five minutes apart, then given up on **once with one log line**, and the count is in Postgres so deploys do not reset it. Cancelled and past bookings were never retried; that is unchanged.

**Retest (after deploy)**
1. Wait two minutes (the backfill verifies existing upcoming bookings; Render shows `[jobs] event id backfill {...resolved: N...}`).
2. Book a session, then within a minute delete its event in Google Calendar.
3. Render should show, within seconds: `[nylas] calendar event matched booking <id>, cancel scheduled for HH:MM UTC`. Five minutes later: `calendar event deleted, still gone after the wait -> refunded`, the booking cancelled, the refund and the Sharetribe emails.
4. If instead you see `calendar event did not match any booking (event.deleted, grant xxxxxxxx, event xxxxxxxx)`, send me those two short ids: they say exactly what Nylas called the event.

**Not verified:** the cause itself (see above), and the new matching against live Nylas.

**Merged with #28 (Postmark), 2026-11-13.** Both kept. One change beyond the merge: the Meet-link lookup for session emails (`sessionEmails.js`) now uses only a *verified* event id (`db.findVerifiedEventIdForBooking`). With none yet, it asks Nylas for the booking's event, stores that as verified, and reads the Meet link with it. It never uses the id remembered from the creation response.

---

## HANDOFF — 2026-11-13 (Postmark: session reminders and reschedule confirmations)

**Branch / PR:** `postmark-emails`, one PR against `main`, not merged.

**What it does**
- **Reminder:** one email, 24 hours before each confirmed session, to the client and to the coach. Booked less than 24 hours ahead: none.
- **Reschedule:** the old reminders are cancelled, new ones scheduled from the new time, and both people get "your session has moved" with the old and new time.
- **Cancelled** (any way, including the coach deleting the event once its five-minute wait ends): the reminders are cancelled.
- All of it is rows in Postgres picked up by the sweeper tick, each sent at most once (two workers or a restart cannot double one). A failed send is reported to Sentry as `postmark-send-failed` and tried again on the next tick, three tries in all.
- Nothing sends until `POSTMARK_SENDING_ENABLED=true`. Scheduling goes on while it is off, so switching it on finds the reminders ready.
- Times are in each person's timezone: the coach's working-hours zone; the client's from their browser at checkout (saved from now on). Existing bookings have no client timezone, so their email shows the coach's timezone and says so.
- Everything else (booked, cancelled, late-cancelled, payouts, reviews) stays with Sharetribe.

**One thing to check before you start:** `render.yaml` had no Postmark variable, so I added **`POSTMARK_SERVER_TOKEN`** (secret, no value in the repo) and **`POSTMARK_SENDING_ENABLED`** (`false`). If you stored the token in Render under a different name, either rename it to `POSTMARK_SERVER_TOKEN` or tell me the name and I will change the code.

**Steps for you**
1. Merge and wait for the Render deploy. Nothing is sent yet.
2. In Render, check `POSTMARK_SERVER_TOKEN` exists on `revie-dev` (see above). Leave `POSTMARK_SENDING_ENABLED` as `false`.
3. Create the templates in Postmark, from the repo root with the revie-dev server token (Postmark > Servers > revie-dev > API Tokens). First a check that makes no changes: `POSTMARK_SERVER_TOKEN=<token> node scripts/postmark-create-templates.js --dry-run`. It prints `valid` for each of four templates. Then without `--dry-run` to create them (`created` x4). Running it again later leaves templates you have edited alone; `--overwrite` replaces them with the repo wording. Edit the wording in Postmark afterwards if you like (Templates > the four `session-...` ones), keeping the `{{variables}}`.
4. In Render, set `POSTMARK_SENDING_ENABLED` to `true` and let it redeploy. (If your Blueprint syncs, also change the value in `render.yaml` so a sync does not turn it off.)
5. Retest:
   a. Book a session about **25 hours from now** as the client. In Render's logs look for `[jobs] reminders queued` or nothing yet; in about an hour (24 hours before the session) both of you get a reminder, and Render logs `[postmark] sent reminder to client (...)` and the same for coach.
   b. Book another **more than a day ahead** and **reschedule it** from the order page: within a minute both of you get "Your session has moved", and its old reminder never arrives.
   c. Book a third, then **cancel it** (or delete its event and wait five minutes): no reminder arrives, only Sharetribe's cancellation email.
   d. Book one **less than 24 hours ahead**: no reminder.
   e. Check the emails: your name, the coach's name, the date and time in your own timezone (an old booking shows the coach's timezone with a sentence saying so), the Meet link, the "See your booking" button in maroon, and for the client the line about rescheduling and the 48-hour charge.
   f. If anything fails, Sentry shows `postmark-send-failed` (ids and the recipient's domain only; no addresses).

**Draft copy** (also in `server/email/templates.js`; the same in Postmark once created). Voice: warm, plain, short. Subjects: client reminder "Tomorrow: {{sessionName}} with {{coachName}}"; coach reminder "Tomorrow: {{sessionName}} with {{clientName}}"; client reschedule "Your session has moved to {{sessionDate}}"; coach reschedule "Your session with {{clientName}} has moved". Bodies are in the PR description.

**Not verified:** a real send (I have no access to the Postmark token, so the templates were never run through Postmark's validator: step 3's `--dry-run` is where that happens, and it stops before creating anything if one is rejected), and that `old_start_time` arrives in a real reschedule notice (it is in Nylas's sample notice; our own row is the fallback).

---

## HANDOFF — 2026-11-12 (release-5 on Dev)

**Branch / PR:** `release-5-dev-rollout`, one PR against `main`, not merged. The Sharetribe changes below are already done on Dev.

**Done on Dev (not Test, not Live):** `default-booking` version 5 pushed to `revie1-dev` with alias `release-5` (release-4's process plus the corrected cancellation emails). All three enabled calendar listings moved from release-4 to release-5: **Test Session** (`6aa17447…`), **Test Session 1** (`6af4acb6…`) and **Test 2** (`6af4daab…`), all published. For each the sync signature was re-stamped in the same step (only `nylasSyncSignature` was written; nothing in Nylas was touched), and a dry run of the reconcile loop now reports all three `unchanged` with no writes. The loop cannot move one back: an enabled listing keeps its own alias whatever `BOOKING_PROCESS_ALIAS` says. The fourth published listing is not a calendar listing (no calendar, release-1) and was left alone. Test's process list is unchanged.

**You need to do:** set `BOOKING_PROCESS_ALIAS` on the Render service `revie-dev` to exactly **`default-booking/release-5`** (the Blueprint in `render.yaml` now carries it; set it by hand if the Blueprint does not re-sync). This only affects listings enabled from now on; the three above are already on release-5. Also still yours: Console → Design → Branding email button colour `#310416` on Dev, and the optional email text keys in `docs/email-texts-release-5-paste-into-dev.json`.

**Cutover (logged in `docs/go-live-plan.md`):** Test and Live still need release-5 pushed and their email button colour set.

**Retest:** book a session on any of the three listings, cancel it, and check the email shows the refunded amount (not 0.00) and, for a coach cancellation, the new wording.

---

## HANDOFF — 2026-11-12 (accidental deletions: wait before believing a calendar deletion)

**Branch / PR:** `delayed-calendar-cancel`, one PR against `main`, not merged. Merged with `main` after the cancellation-emails PR (#25): the coach-cancel path that runs after the five-minute wait is the same `processBookingCancelled`, so it writes `cancelledBy: provider` and the refund amount before the refund, and the email shows the right amount (tested end to end in `calendarEventSync.test.js`).

**What changed**
1. **A calendar deletion now waits five minutes.** When Nylas reports a Revie booking's event as cancelled or deleted, nothing is cancelled: a row goes into Postgres (`nylas_event_cancellations`) due in five minutes. The sweeper's tick (every minute, in the web service) picks up due rows, reads the event again from Nylas, and only a still-cancelled or gone event runs the existing coach-cancel path (full refund, Sharetribe cancellation emails). If it is back (undo, restore) nothing happens and a log line says so once. A notice that the event is confirmed again ends the wait immediately. Restarting or deploying during the wait loses nothing, because the wait is in the database. A real `booking.cancelled` from our own cancel button is **not** delayed.
2. **Found and fixed on the way:** a refund that failed would have left the booking marked cancelled but unrefunded and then been skipped on retry. The retry now looks at the transaction itself, so it is tried again (after five minutes, reported to Sentry as `nylas-event-cancel-failed`).
3. **A client cannot cancel from their own calendar.** Only the coach's calendar is watched. A client declining the invite changes the guest list on the coach's event, whose status stays confirmed, so it is ignored (tested); a client deleting their own copy produces nothing we receive, and the same event id under any other grant never matches a booking (tested).
4. **Client cancel button:** it already had a confirm step ("Cancel this session?" with "Yes, cancel my session" / "No, keep my session"). Inside 48 hours it said "It's less than 48 hours away, so you'll still be charged for it." Now it says "…so you'll still be charged in full and you won't get a refund.", the go-ahead button reads "Cancel and pay in full" (instead of the harmless-sounding "Yes"), and the cancelled message says "charged in full". If the server cannot say whether it is inside 48 hours, the generic text now mentions the charge too.

**Retest, step by step**
1. After deploy, book a session as a client, then as the coach delete its event from Google Calendar.
2. Straight away: nothing changes in Revie (the booking is still accepted, no refund).
3. Press undo in Google Calendar within five minutes. Five minutes later: still accepted. Render logs say the event was restored.
4. Delete it again and leave it. About five to six minutes later: the booking is cancelled, the client is refunded in full and both get the cancellation email. Render shows `[jobs] calendar deletions {...cancelled: 1}`.
5. As the client, decline the invitation in your own Google Calendar for another booking: nothing happens in Revie.
6. As the client, press "Cancel session" inside 48 hours: the wording names the full charge, the button reads "Cancel and pay in full".

**Not verified:** against live Nylas and Google. In particular what Nylas sends when the coach undoes a deletion (a `confirmed` update, or nothing: both are handled, because the event is read again at the end of the wait anyway), and that a restored Google event is returned by the event lookup.
---

## HANDOFF — 2026-11-12 (cancellation emails: real refund amount, who cancelled, button colour)

**Branch / PR:** `cancel-emails`, one PR against `main`, not merged. Separate from the accidental-deletion PR.

**Causes**
1. **"Your refund of 0.00 USD":** the cancel transition refunds in full, Sharetribe then reports the customer's total (`payin-total`) as 0, and the email is rendered after that. Checked on two real cancelled Dev transactions: `payinTotal` 0, with the original and the reversal line items both listed. The email template has no way to tell the original item from its reversal (documented line-item fields have no reversal flag, and only `eq` exists as a comparison), so it cannot work the amount out itself.
2. **Orange button:** every Sharetribe template reads the colour from Console's branding (`marketplaceColors.notificationPrimaryButton`), which on Dev is `#ff9352`. Not a template or shared-style problem.

**What changed**
- The server now writes `cancelledBy`, `refundAmount` and `refundCurrency` to the transaction metadata **before** it runs the refunding cancel (`bookingSync.js`). Written once, never overwritten by a redelivery, in the currency's own decimals, and not written when there is nothing to refund. This works for every cancellation path (client button, coach deleting the event).
- `booking-canceled-to-customer` (release-5 template): client cancelled keeps "Session cancelled." / "Pick another time" and now shows the real refund; coach cancelled (including deleting the calendar event) gets "Your session was cancelled" / "{coach} cancelled your {session} session. You'll get a full refund of {amount}; it can take 5 to 10 days to reach your card." / "Find another time" linking to the session. If there is no amount (an operator cancelling from Console) it says "Your refund is on its way", never 0.00. The subject follows the same split.
- Late-cancel emails: the client's now says what they were charged, the coach's what they will be paid (both correct there, nothing is refunded). The coach's cancellation email has no amount, so nothing to fix.
- Rendered all of them with Sharetribe's own preview (`flex-cli notifications preview`) against sample data, including the coach-cancelled variant forced on.

**You need to do**
1. **Console, Dev:** Design → Branding → the email button colour (`notificationPrimaryButton`, now `#ff9352`) → set `#310416`. The templates already use white text. This fixes every Sharetribe email. Test and Live at cutover (logged in `docs/go-live-plan.md`).
2. **Email texts:** the new keys are in `docs/email-texts-release-5-paste-into-dev.json` (8 keys). They all have identical in-template defaults, so pasting is optional (it only makes them editable). `BookingCanceledToCustomer.Content`, already in your Console, needs no change: it still says "Your refund of {amount} {currency}", and it now receives the refunded amount. The exact keys: `BookingCanceledToCustomer.SubjectByProvider`, `.TitleByProvider`, `.ContentByProvider`, `.ContentByProviderNoAmount`, `.CtaByProvider`, `.ContentNoAmount`, `BookingLateCancelledToCustomer.ContentWithAmount`, `BookingLateCancelledToProvider.ContentWithAmount`. Old keys that are now unused and can stay or go: `BookingLateCancelledToCustomer.Content`, `BookingLateCancelledToProvider.Content`.
3. **Push release-5 (not done by me):** template changes only reach a process by a push, and only new transactions use it. From the repo root: `npx flex-cli process push --path ext/transaction-processes/default-booking --process default-booking -m revie1-dev`, then `npx flex-cli process create-alias --process default-booking --version 5 --alias release-5 -m revie1-dev` (same for `revie1-test` if you want it there), then move the Test Session listing (`node scripts/dev-listing-test-helper.js use-release-5 --listing <id> --yes`, through `op run --env-file=.env --`) and set `BOOKING_PROCESS_ALIAS=default-booking/release-5` on Render. Tell me and I will do the push and the listing move.

**Retest:** after 1 to 3, book a session and (a) cancel it as the client more than 48 hours ahead; (b) book another and delete its event from Google Calendar; (c) book a third inside 48 hours and cancel. Expected: (a) "Your refund of 50.00 USD", orange gone; (b) "Your session was cancelled" with the coach's name and "Find another time"; (c) "you've still been charged 50.00 USD".

**Not verified:** a real send of the new templates (the preview uses Sharetribe's sample transaction, so `metadata.refundAmount` itself was checked only through the server tests and the documented `metadata` field; the first real cancellation after the push is the proof).

---

## HANDOFF — 2026-11-11 (session wizard tab fix, coach setup card)

**Branch / PR:** `session-wizard-and-setup-card`, one PR against `main`, not merged.

**Bug 1, cause:** the wizard's check for "fixed-length session" read `listingTypeConfig.unitType`. The hosted listing type does have `unitType: "fixed"` at the top level (Dev: `signature-session`, process `default-booking/release-1`), but the app restructures hosted listing types on load (`restructureListingTypes` in `configHelpers.js`) and moves it to `transactionType.unitType`. So on the deployed site the check was always false and the Availability tab stayed; the Next button is disabled there because the tab is incomplete until a default schedule is set. #21's test passed because it used a hand-written config in the wrong shape. Publishing itself is not gated on an availability plan anywhere in the wizard (the tab list decides what is required), so with the tab gone a session goes Details → Pricing → Photos and publishes without one; whether the Marketplace API accepts a booking listing with no plan is only checked end to end (step 3 below). The fix reads `transactionType.unitType`; the new test runs the real hosted shape through `mergeConfig`, and fails against the old check (checked).

**Bug 2, what changed:** on the coach's own session listing the red "Connect your calendar..." sidebar text and the dark "Please add your payout details" banner are replaced by one setup card in the sidebar: "Clients can't book this session yet" / "Finish these and it goes live automatically." with two steps, "Connect your calendar" (to `/account/calendar`) and "Add payout details" (to the stock payout page), each a secondary button until done and a tick with no button once done. Maroon text, body size, no error red. When both are done the card does not render; a plain "we're setting up this session" line shows meanwhile if the server has not finished. Clients and visitors see "This coach isn't taking bookings yet." in plain body text. The stock payout banner is hidden on fixed-length session pages only. Card states are also in the styleguide (Components → SessionSetupCard).

**Payouts are now required for a session to go live (added to this PR at your request):** `ensureBookable` only enables calendar booking when the coach has a connected calendar **and** `stripeConnected`. Calendar only or payouts only: not bookable (clients see "This coach isn't taking bookings yet", the coach sees the setup card). Payout status is part of the sync signature, so adding payout details enables the listing on the next loop, within a minute. If an enabled listing's coach loses `stripeConnected`, booking is switched off on it and reported to Sentry once (`nylas-booking-disabled-no-payouts`). If the status cannot be read, the listing is left alone. Existing listings whose coaches already have payouts do not change (dry run on both Dev listings: only a signature key is rewritten). Tests: calendar only, payouts only, both, payouts added later (next loop), payouts removed (off, reported once, back on when re-added), unknown status, and the old-signature listing, plus the whole loop end to end.

**Retest, step by step**
1. After deploy, as a new coach, start a new Signature Session. The steps should be Details, Pricing, Photos only, with no Availability tab and no "set a default schedule" gate.
2. Publish it. It must publish without an availability plan (watch for an API error on the last step; if there is one, tell me the message).
3. Open the published listing as the coach with no calendar and no payouts: one card, two buttons, no red text and no dark banner.
4. Connect the calendar and come back: that step has a tick and no button, and the payout step still has its button. The listing must **still not** be bookable: open it as the client (second browser) and it says "This coach isn't taking bookings yet." in normal text. In Console, `calendarBookingEnabled` should not be true.
5. **Add payout details last** (account settings, Payments). Then wait: **within a minute** the coach's card disappears (after a refresh), the client's page shows the booking form, and Console shows `calendarBookingEnabled: true` with the configuration ids. Watch Render's logs for `[jobs] reconcile` with `synced: 1`.
6. Optional: remove the payout details in Stripe (or, simpler, ask me to) and within a minute the client's page goes back to "isn't taking bookings yet" and Sentry shows one `nylas-booking-disabled-no-payouts` event.

**Not verified:** the card and the wizard on the real site while logged in (the card states were viewed in the styleguide in a browser; the wizard and listing page are covered by tests only), and publishing without a plan against the live API.

---

## HANDOFF — 2026-11-11 (coach deletes the event from Google Calendar: refund)

**Branch / PR:** `coach-calendar-delete-refund`, one PR against `main`, not merged.

**Cause:** the Nylas webhook destination on revie-dev is subscribed to `booking.created`, `booking.pending`, `booking.rescheduled` and `booking.cancelled` only. `booking.cancelled` is for cancellations made *through* the Scheduler. A coach deleting the event in Google Calendar is a plain calendar change, which Nylas reports as `event.updated` (status `cancelled`) or `event.deleted`, so Nylas never called us. Render's logs confirm it: in the last 30 hours the only webhook request was one `booking.created`; nothing for the deletion.

**What changed:** `calendarEventSync.js` handles `event.updated` / `event.deleted`. It matches an event to a booking only by the stored grant id + event id (new table `nylas_booking_events`), ignores everything else straight away, and sends a match through the same cancel path as `booking.cancelled` (a coach cancellation: full refund, Sharetribe's cancellation emails, `cancelledBy: provider`; if the client had used our cancel button first, it is treated as theirs). Safe to repeat: a second notification, or `booking.cancelled` arriving too, refunds nothing further. The event id is stored when a booking is made (it is in the creation response, not in the `booking.created` webhook) and refreshed on reschedule; `eventIdBackfill.js` fills it in for bookings that have none.

**Needs you (I did not touch the Nylas dashboard):** add two triggers to the existing webhook destination, then retest.
1. Open the Nylas dashboard, switch to the **EU application** (the one used by revie-dev), go to **Notifications**, open the webhook destination whose URL is `https://revie-dev.onrender.com/api/nylas/webhooks`, press **Edit**.
2. Under the event triggers tick **`event.updated`** and **`event.deleted`** (keep the four `booking.*` ones ticked). Save. The signing secret does not change, so nothing needs updating in 1Password or Render. (If the dashboard does not list them, the same change can be made through the API; ask and I will give you the call.)

**Retest, step by step**
1. Merge, wait for the Render deploy, and do step 2 above.
2. Wait two minutes. The server finds the calendar event of each existing upcoming test booking by itself (Render logs show `[jobs] event id backfill {...}`; `resolved` should equal `checked`). A booking that was already cancelled by hand before this is not fixed retroactively; refund that one in Stripe/Console if you still want it.
3. As a client, book a session (or use an existing upcoming one).
4. As the coach, delete the event from Google Calendar.
5. Within about a minute: the order page and inbox read cancelled, Stripe shows a full refund, the client and the coach each get the Sharetribe cancellation email, and the transaction in Console is `cancelled` with `cancelledBy: provider`. Render shows `[nylas] event.updated -> refunded`.
6. Delete an event that is not a Revie session (any ordinary calendar entry): nothing happens and nothing is logged beyond the access line.

**Not verified:** against live Nylas. I confirmed from Nylas's own mock payloads that `event.updated` carries `id`, `grant_id`, `calendar_id` and `status`, that a deleted Google event is kept as `status: cancelled` (seen on this coach's calendar), and that the booking object returned by Nylas has an `event_id`. Not confirmed: the exact notification Nylas sends for a Google deletion (the Nylas help page that says Google gets `event.updated` could not be opened; both triggers are handled for that reason), and that reading a booking back with a session works for the backfill. If the backfill cannot resolve a booking, only bookings made after this deploys are covered; the log line says so.

---

## HANDOFF — 2026-11-10 (coach booking setup: automatic, with working hours)

**PRs, both not merged:** #20 (server, stacked on #19) and this one (client, stacked on #20). Merge in order: #19, #20, then this.

**What it does:** a coach who has connected their calendar no longer needs any manual step for clients to be able to book their sessions. Every minute the server checks every published session listing and, for coaches with a calendar, sets each one up: a Nylas configuration per session length (price variant), the calendar, working hours, notice, and the release-4 process (new listings are stamped release-1 by the listing type). The same happens straight away when a coach connects a calendar or saves their hours. On the coach side: **Account settings → Calendar** now has **Working hours** (days, start, end, timezone; default Mon-Fri 9:00-17:00). A session whose coach has not been set up shows "This coach isn't taking bookings yet." instead of the old booking form; the coach sees a link to connect their calendar. The listing wizard no longer asks for availability on sessions.

**Changed from the plan:** (1) hours are stored with ISO weekday numbers (1 = Monday), the shape the availability filter already used, not day names; (2) the loop skips a coach with no calendar after one query (their author record comes with the listings), so it costs nothing for coaches who have not connected; (3) listings enabled before this (the Test Session) are *adopted*, not re-synced: only a signature key is written, checked by a dry run against the real listing; (4) a listing that already works keeps its process alias; only new listings get `BOOKING_PROCESS_ALIAS`; (5) the stock `BookingFixedDurationForm` is no longer rendered by `OrderPanel` at all (a fixed-length session without calendar booking shows the message), and the AVAILABILITY wizard step is hidden for every `fixed` listing type, not by listing type id.

**Fresh-coach test on revie-dev, step by step (plain language)**

Before you start: both PRs merged and deployed; Render's `BOOKING_PROCESS_ALIAS` reads `default-booking/release-4`; you have a brand-new Google account for the coach (add it as a test user in your Google Cloud OAuth consent screen) and a second Google account for the client; the Nylas Essentials plan allows 10 connected accounts, so check you have room.

1. In a private window, sign up on revie-dev as a **coach** with the new Google account.
2. Go to **Account settings → Calendar**. Check you see "Connect Google Calendar" and, below it, **Working hours** already set to Mon-Fri, 09:00 to 17:00, in your own timezone. Change nothing yet, or change it and press **Save hours** (you should see "Saved...").
3. Create a **Signature Session** with **two price variants** (for example 30 and 60 minutes), add a photo, and publish it. Check the wizard did **not** ask for availability, and that the listing is **Published** (not draft).
4. Open the listing as the **client** (second browser, second account). It should say **"This coach isn't taking bookings yet."** and no booking form. Open it as the coach: it should say "Connect your calendar to start taking bookings" with a link.
5. As the coach, press **Connect Google Calendar** and approve. You should land back on the Calendar page with "Your Google Calendar is connected."
6. Wait up to one minute, then reload the listing. As the coach the message goes away; as the client you now get the booking form, with **both lengths** offered and slots **only Monday to Friday, 09:00 to 17:00** (in the coach's timezone).
7. In **Sharetribe Console**, open that listing's public data. You should see `calendarBookingEnabled: true`, two ids in `nylasConfigurationIds`, `nylasOpenHours`, `transactionProcessAlias: default-booking/release-4` and `nylasSyncSignature`. **The listing must still be Published**: this is the check that a server update does not unpublish it. In the Nylas dashboard the coach's account should show two configurations.
8. As the client, book a slot with a Stripe test card. The transaction should end up **Accepted** on release-4, with an event (and a Meet link) on the coach's Google Calendar.
9. As the coach, change the hours to **Tue-Thu, 10:00 to 14:00** and save. Within a minute the client should be offered only those slots. The booking from step 8 is untouched.
10. As the coach, edit the listing and add a **90-minute** variant. Within about a minute the client can pick 90 minutes too, and Console shows three ids.
11. Check **Render's logs** for lines starting `[jobs] reconcile` and **Sentry** for no `nylas-ensure-bookable-failed`.
12. Open the existing **Test Session** listing: it should be exactly as before (still bookable, hours unchanged).
13. Optional: as the coach, connect a **different** Google account. You should get a Sentry event tagged `nylas-grant-changed`, and the listings point at the new calendar.

If step 6 is still the message after two minutes: check the Render logs for `[nylas] Reconcile is paused` (alias missing) or a Sentry `nylas-ensure-bookable-failed` event.

**Not verified:** anything against live Nylas and Sharetribe beyond a read-only dry run on the Test Session (a full sync of a new listing, that an operator update leaves a published listing published, the advisory lock on real Postgres, the new Calendar page logged in, and the listing page message). They are steps 3 to 7 above.

**What's next:** nothing marks a listing paused when a coach's Google grant stops working (the app is in Testing mode, so refresh tokens expire after 7 days); no hours check when a booking is created (by decision); one schedule per coach, not per listing.

---

## HANDOFF — 2026-11-10 (coach calendar connect: Calendar tab in account settings)

**Branch / PR:** `coach-calendar-connect`, one PR, not merged.

**What changed:** coaches now have a normal way to connect their Google Calendar, which is also the flow to film for Google's OAuth verification. New page **Account settings → Calendar** (`/account/calendar`, `src/containers/CalendarSettingsPage/`), visible only to users whose user type has the provider role. Not connected: the explanation and a primary "Connect Google Calendar" button that goes to `/api/nylas/connect?provider=google&returnPath=/account/calendar`. Connected: "Google Calendar connected", "Connected as {email}" and a "Reconnect" link to the same URL. The Nylas callback now returns to this page by default (it used to land on `/`), and the page shows the result (`?calendarConnect=connected|declined|failed`). Nothing in the server flow changed apart from that default.

**Findings (before building):** nothing in the UI linked to `/api/nylas/connect` (or `/api/nylas/enable-listing`) before this. The connection is stored by the callback on the coach's user: `privateData.nylasGrantId/Provider/Email` (readable only by that user and the Integration API) and the public flag `publicData.calendarConnected`/`calendarProvider`. The Google *login* flow requests `plus.login`, `userinfo.profile`, `userinfo.email` and nothing else; calendar scopes come only from the Nylas Google connector.

**Not verified:** the full round trip with a real Google account (needs a logged-in coach on Render; the page was only viewed logged out locally), that Reconnect reuses the same grant id in Nylas, and that "connected" still means a working grant (the Google OAuth app is in Testing, so refresh tokens expire after 7 days; the flag is not cleared when that happens).

**Follow-up on the same PR (Nov 10):**
1. Google login no longer requests the retired `plus.login` scope; it asks for `openid`, `userinfo.profile`, `userinfo.email`. `openid` is kept because our callback reads the `id_token`. Tests assert the exact list and that no calendar scope is ever requested. **Not verified against real Google** (nothing can be, short of a login on Render after deploy: sign in with Google once and check it still works).
2. Reconnect safety. Per Nylas's docs the same email address keeps the same grant id; a different account is a new grant. The callback now compares the new grant with the one stored on the coach and, if different, `grantChange.js` re-creates their calendar listings' configurations on the new grant and repoints the listings, and always reports to Sentry (`nylas-grant-changed`) with the sessions left on the old calendar. Tests for the changed, unchanged, first-connect and handler-failure cases.
3. Report only: a new coach cannot yet get a bookable listing; see the PR conversation. `enable-listing` has no caller, and nothing sets `nylasOpenHours` either (a coach enabled by script would be offered 24/7 slots).

**What's next:** the coach-side "enable booking on this listing" UI (`/api/nylas/enable-listing` still has no caller), and showing a coach when their grant has expired.

**Blocked / needs a decision:** whether to drop `plus.login` from the Google login scopes (Google+ is retired; it is stock template code and not a calendar scope, but it will show on the verification scope list).

---

## HANDOFF — 2026-11-05 (release-4: late cancellations get their own state)

**Branch / PR:** `late-cancel-release-4`, one PR, not merged.

**Process (pushed to Dev and Test only; Live untouched):** `default-booking` version 4, alias `release-4`, on `revie1-dev` and `revie1-test` (Console list shows 0 transactions on it in both when pushed). New: `transition/late-cancel` (operator, `accepted → late-cancelled`, no refund action, no `cancel-booking`), `transition/complete-late-cancelled` (time-triggered at booking end + 2 days, `stripe-create-payout`, into `late-cancelled-completed`), no review transition or notification on that path, late-cancellation emails to both sides, and the usual "money paid" email at the payout.

**Dev listing:** the Test Session listing (`6aa17447…`) moved release-3 → **release-4** (status before: `default-booking/release-3`; after: `default-booking/release-4`; configuration, lengths and `calendarBookingEnabled` unchanged). Dev transaction `6aed1131…` (release-3, still accepted) now carries `lateCancelledAt` / `cancelledBy: client` in its metadata so the new UI shows on it.

**Policy implemented (decisions of Nov 5):** the client's cancel button first writes `cancelRequestedBy: customer` (and now refuses to cancel if it cannot, so a late cancel can never be refunded as a coach one). The `booking.cancelled` webhook: no note = coach → `transition/cancel`, full refund at any time, `cancelledBy: provider`; note + over 48 h → refund, `cancelledBy: client`; note + inside 48 h → `transition/late-cancel`. A release-3 transaction answers 409 to `late-cancel` (same as "already made"), so the webhook re-reads the last transition and, for release-3, only writes the metadata; the UI still shows it as a late cancellation. The "coach-cancelled late" UI states from PR #17 are gone (a coach cancellation is a plain refund now).

**Judgement call to check:** `BookingCanceledToProvider` used to say "{client} cancelled…"; `transition/cancel` now also runs for coach cancellations, so the coach email moved to a neutral new key `BookingCanceledToProvider.ContentNeutral` ("{listing} with {client} is cancelled, and it's off your calendar."). Release-3 transactions keep the old template.

**Tests:** server and client suites pass (webhook decision table, cancel-note-required, release-3 fallback, real-state UI, activity feed).

**Regan, to do**
1. Merge, then check Render's `BOOKING_PROCESS_ALIAS` is `default-booking/release-4` (the Blueprint carries it; set it by hand on `revie-dev` if the Blueprint is not re-synced). Until then a *newly enabled* listing would be stamped release-3 (the Test Session listing is already on release-4).
2. Paste `docs/email-texts-release-4-paste-into-dev.json` into Dev's Console Email texts (the late-cancel keys have in-template defaults, so emails work before the paste; the paste makes them editable).
3. Run scenarios 7 and 8 in `docs/test-script-booking-recovery.md`.

**What's next:** Postmark reschedule and reminder emails; at cutover, push release-4 to Live and set the alias on the production service (logged in `docs/go-live-plan.md`).

**Blocked / needs a decision:** none.

---

## HANDOFF — 2026-11-05 (late-cancellation visibility)

**Branch / PR:** `late-cancel-visibility`, one PR, not merged. No process change, nothing pushed to Sharetribe.

**Investigated (test transaction `6aed1131…`, cancelled by the client at 23:49:33 UTC, session 7 Nov 00:00 UTC):** Render shows the webhook arriving, signed correctly, and ending `booking.cancelled -> charged-late-cancellation`. **The calendar event is gone**: the coach's calendar has no events in that slot (read-only check against Nylas EU). Sharetribe still says `accepted` and will auto-complete about 9 Nov 01:00 UTC (booking end + 2 days), paying the coach, and send both sides the review emails.

**What changed (code only)**
1. The `booking.cancelled` webhook writes `lateCancelledAt` and `cancelledBy` (`client` / `coach`) onto the Sharetribe transaction's metadata (visible in Console). Written once; a redelivered webhook does not move the time; a failed write makes the webhook fail so Nylas delivers it again. The client's cancel button leaves `cancelRequestedBy: 'customer'` first (removed again if Nylas refuses).
2. A late-cancelled session now shows as cancelled: order-page heading ("Session cancelled." / coach: "{client} cancelled late. You'll still be paid.") plus a line saying the charge stands; inbox status ("Cancelled, charged" / "Cancelled late, you'll be paid"), not "Booked" and not "Leave a review"; the activity feed gets a cancellation entry and the later automatic completion reads as a charge/payout; the review button and link are gone on the page; the topbar count no longer counts it.
3. After the client cancels, the order page re-reads the transaction at 3, 8 and 20 seconds so the heading catches up with the webhook without a reload.
4. New repo-owned translation keys only (`late-cancelled`, `late-cancelled-by-coach`); Console shadows none of them.

**Not fixed, needs a process version (plan below, not built):** Sharetribe's own review emails on `transition/complete`, and the `Accepted`/`Delivered` state in Console.

**What's next**
- Regan decides on the release-4 plan (a `late-cancel` operator transition into its own state, with a time-triggered payout and no review notifications, and the cancellation emails that do not exist today). Existing transactions stay on release-3, so the code above remains the safety net for them.
- Product decision: a **coach** who cancels inside 48 hours from their calendar also leaves the client charged, because the webhook cannot tell a coach-cancel from a client-cancel except by our note. The UI now says so honestly ("cancelled by you" / "{coach} cancelled"), but the policy itself is unchosen.

**Blocked / needs a decision**
- Release-4 go-ahead (above).

---

## HANDOFF — 2026-11-05 (create-booking customer check, sweeper cutoff, order-page retry)

**Branch / PR:** `create-booking-fix`, one PR, not merged. Keeps the PR #15 logging.

**Root cause (Regan found it in the new log line):** `create-booking refused: caller is not the customer … customer=missing`. The customer check read `tx.relationships.customer`, which a Marketplace API transaction only carries when `include: ['customer']` is requested. So the fast path was refused for every real customer from Oct 27 (PR #6 added the check) until now; the sweeper hid it by booking on its next tick. The "5 seconds" on Nov 4 was a lucky tick, not the US app; the EU switch did not cause this.

**What changed**
1. `loadCalendarBookingTransaction` includes the customer and returns `customerId`; new `verifyCaller` (strict: a different user is refused; a missing relationship is settled from the caller's own orders, not treated as "not the customer"). Tests: real customer allowed, other user refused, relationship missing (allowed for the owner, refused for a stranger, Sharetribe failures surface).
2. Sweeper cutoff filtered in our code (`lastTransitionedAt`), two minutes, 60-second tick. The API ignores `lastTransitionedAtEnd`. Tests with a mocked SDK.
3. The order page asks the server to create the booking once more after ten seconds if it is still "Confirming…" (customer only, once per transaction; initiate is never retried).

**Expect after deploy:** a booking confirms in about 5 seconds again via the fast path (log: `[nylas] webhook POST … signature=valid trigger=booking.created` right after payment, no sweeper line). If it does not, `create-booking refused (…)` now says why.

---

## HANDOFF — 2026-11-05 (EU switch: slow first booking, webhook investigation)

**Branch / PR:** `nylas-webhook-logging`, one PR, not merged.

**Finding (read-only; nothing in Nylas, Render or the listing was changed):** Nylas **does** reach us on the EU app. The EU destination is active with the four triggers and the right URL. For the 21:45 booking, Render shows `POST /api/nylas/webhooks 200` from Nylas at 21:46:38 (`booking.created … customFields=true`, then `-> accepted`). The ~50 seconds were not the webhook: the browser's `POST /api/nylas/create-booking` returned **403 in 148 ms** right after payment, so the fast path never ran; the 60-second sweeper then created the booking, Nylas's webhook arrived two seconds later, and acceptance followed. Payment 21:45:49 → accepted 21:46:39.9 (50.8 s); on the old US app the same flow took 5.3 s.

**Why "no webhook in the logs":** Render's request log lines carry the path in labels, not in the message text, so a text search for the path finds nothing.

**What changed:** one access-log line for every webhook request (`[nylas] webhook POST <path> signature=valid|invalid|missing trigger=<type>`; no payload, signature or secret), a log line for the challenge, and a log line for a create-booking refusal. Server tests: 413 pass.

**Still open (not fixed):** why create-booking answered 403 (not the same user: customer and coach are different accounts; likely our own customer check or a session-token race, which the new log line will show on the next booking); the sweeper's age cutoff is ignored by the API (see tech-constraints.md). Proposed: send create-booking again from the order page if the booking has not confirmed after ~10 seconds, and make the sweeper's cutoff real (filter on `lastTransitionedAt`) with a short cutoff and tick.

---

## HANDOFF — 2026-11-05 (Dev moves to the EU Nylas app: code and config side)

**Branch / PR:** `nylas-eu-switch`, one PR, not merged. PR #12 (the decision and migration steps) is merged and the two old US-app test bookings are cancelled.

**What changed**
- `render.yaml`: `NYLAS_API_BASE_URL` is `https://api.eu.nylas.com`. The server's fallback default (`server/api/nylas/config.js`) and `SETUP.md` are EU too, so a missing variable can never silently send coach data to the US.
- `docs/tech-constraints.md`, `SETUP.md`, `CLAUDE.md`: exact 1Password item and field names for the EU credentials (`nylas_eu_api_key`, `nylas_eu_client_id`, `nylas_eu_webhook_secret`, field `credential`) and what to set on Render.

**Regan's part (not done by me):** create the three 1Password items and point `.env` at them; set `NYLAS_API_KEY`, `NYLAS_CLIENT_ID`, `NYLAS_WEBHOOK_SECRET` and `NYLAS_API_BASE_URL` on Render `revie-dev` and redeploy; create the webhook destination in the EU dashboard (`https://revie-dev.onrender.com/api/nylas/webhooks`; `booking.created`, `booking.pending`, `booking.rescheduled`, `booking.cancelled`); register `https://revie-dev.onrender.com/api/nylas/callback` as a callback URI in the Nylas EU app; delete the old US destination.

**Still to do after she confirms those and merges:** connect `hello@revie.love` to the EU app (`/api/nylas/connect?provider=google` while logged in on Render), then `scripts/dev-resync-listing.js` for the Test Session listing (`6aa17447-bd2d-4465-9a24-38498e5daa62`), then scenarios 1 and 3 of the booking test script on Render.

**Watch:** a Google OAuth app in *Testing* status issues refresh tokens that expire after 7 days, so the connected calendar will stop working a week after connecting until the app is published (and verified). Fine for Dev testing; a go-live item.

---

## HANDOFF — 2026-11-04 (inbox fixes)

**Branch / PR:** `inbox-fixes`, one PR, not merged.

**What changed**
- Notification indicators (inbox count badge, desktop and mobile topbar dots, inbox row dot) are pink with a maroon number/ring; `--revieError` stays for errors.
- Review wording by role: client "Leave a review" (orange tag), coach "Waiting for the client's review" (muted text); a confirmed booking is no longer tagged as a warning. New `isWaiting` state flag and `.stateWaiting` class.
- "Cancelled" spelling in the inbox status, activity feed and order-page titles.
- Topbar search input stays transparent in every state (the template's `input:focus` made it white inside the pill); autofill covered.
- Inbox fixtures (`InboxPage.booking.example.js`) for both roles.

**Console:** only `InboxPage.default-booking.reviewed-by-customer.status` is in Dev's Console of the keys involved; paste `inbox-texts-paste-into-dev.json` or the old wording keeps shadowing the repo. `delivered`, `reviewed-by-provider` and the four `canceled` keys are repo-only.

**Found:** the inbox count is the client's unreviewed completed sessions (a state-name collision with the negotiation process), not unread messages; the coach never gets a count. See tech-constraints.md.

---

## HANDOFF — 2026-11-04 (Layer 2 consistency pass, PR #11)

**What changed**
- **Pairings follow docs/brand.md across components.** Muted text on cream is grey 600 via `--colorTextMuted` (4.9:1; grey 300-500 were 1.8-3.4:1), disabled text `--colorTextDisabled`, text on maroon is off-white not white. Date picker selected day maroon on lavender (was 1.62:1), disabled days 5.3:1, light theme aligned. Disabled buttons, own-message bubbles, the listing action bar, card menu, limited-access banner and the session panel moved to approved pairings. 43 px radii and the hardcoded hex values now use tokens (vendored image-gallery CSS, sanitize.css, calc() pill radii and the code block's monospace left on purpose). Full list by screen: `docs/layer2-before-after.md`.
- **Visual-check fixes (from Regan's pass on Render):** maroon wordmark on light grounds (`Logo tone="onLight"`: checkout header, footer); hero search button 40px with the label centred; topbar search is one cream pill with the icon inside; `REACT_APP_MARKETPLACE_NAME` is now `Revie` in `render.yaml` (it was the environment name `revie_dev` and showed in the Stripe mandate line, page titles and logo alt text; build-time, needs the Render value set and a redeploy).
- **Semantic colours (decision of Nov 4):** error `#B8000A` (`--revieError`, the one colour outside the palette, errors only), success Forest, warnings as an orange tag with a maroon label, never orange text. Inbox "action needed" and the listing page's pending-approval and payout notices are tags.
- **Repeatable checks:** `scripts/audit-css.js` (0 unapproved explicit pairs; the original list of 68 was not in the repo, so this is a re-derived audit), styleguide examples with fixtures (booking form, session panel, topbar, hero search, checkout header, footer).

**Found**
- Dev/Test are private, so the styleguide needs a login; pages were checked by making it public locally (reverted each time, never committed). Checkout and the order page were not screenshotted.
- The booking form test used a fixed September date and went red once it had passed; now relative to today.

**What's next:** inbox fixes (notification colour, review wording, "cancelled" spelling); coach profile redesign (Layer 3); Nylas EU migration when the keys exist (PR #12).

---

## HANDOFF — 2026-10-28 (third session: process release-3)

**Branch / PR:** `process-release-3`, one PR, not merged. PR #9 was merged and deployed first.

**What changed**
1. **Release-3 of `default-booking`:** `transition/cancel` now emails the client and the coach (new templates `booking-canceled-to-customer` and `booking-canceled-to-provider`), and the coach's "operator accepted" template gains a `fixed` branch (`BookingOperatorAcceptedRequest.ContentForFixed`). The process validates locally (`flex-cli process --path`).
2. **Pushed to Dev (`revie1-dev`) and Test (`revie1-test`) only**, version 3 and alias `release-3` on each. Live (`revie1`) untouched.
   - Dev: v3 release-3 (0 transactions), v2 release-2 (6), v1 release-1 (4).
   - Test: v3 release-3 (0), v2 release-2 (0), v1 release-1 (4).
3. **Dev Test Session listing moved to release-3** (`use-release-3` in the Dev helper): `transactionProcessAlias` was `default-booking/release-2` before, `default-booking/release-3` after; the Nylas configuration was untouched and still real.
4. `render.yaml` now sets `BOOKING_PROCESS_ALIAS=default-booking/release-3`.
5. Decision "Which emails come from Sharetribe and which from Postmark" replaced (the diff removes only the old entry). Tech-constraints, go-live plan (cutover list) and test script (scenario 6) updated.

**Departure from the proposed copy:** the cancellation emails carry **no session date**. Sharetribe's booking record never changes after a reschedule, so a date there could be the original time. They link to the order page, which shows the current time.

**Why the refund wording is safe:** `transition/cancel` always runs `calculate-full-refund` and `stripe-refund-payment`, and a cancellation inside 48 hours calls no transition, so the client email is only ever sent when a refund happens.

**For Regan**
- Render: set `BOOKING_PROCESS_ALIAS` to `default-booking/release-3` on `revie-dev` (the Blueprint carries it; set it by hand if the Blueprint is not re-synced). Until then, a newly enabled listing would be stamped release-2.
- Dev Email texts: paste the nine keys in `~/Downloads/revie-console-texts/email-texts-release-3-paste-into-dev.json`.
- Run scenario 6 on Render.

**Not verified:** the new templates have not been rendered by Sharetribe (the push accepted them); the first real cancel will show the email. The timezone of dates in the older emails is still the listing's (coach's) timezone, not the client's.

**What's next:** Postmark module for late-cancellation, reschedule and reminder emails; push release-3 to Live at cutover with `BOOKING_PROCESS_ALIAS` on the production service.

---

## HANDOFF — 2026-10-28 (second session: emails off in Nylas, Console texts, checkout message, release-2 on Test)

**Branch / PR:** `emails-texts-checkout-docs`, one PR, not merged. PR #8 was already merged; its decisions.md diff deleted nothing.

**What changed**
1. **Nylas emails off.** Every configuration is created and updated with `event_booking.disable_emails: true`. Dev's Test Session configuration re-synced: `disableEmails` was unset before, `true` after.
2. **Checkout network error.** A status-less `TypeError` (Failed to fetch, Load failed) at checkout now says "We couldn't reach our servers. You haven't been charged. Check your connection and try again." (new key `CheckoutPage.networkError`). Only the price-estimate call (`transactionLineItems`) retries once on a network error; initiate is never retried silently, because a network error does not say whether the first request reached the server.
3. **Release-2 pushed to Test only.** flex-cli id `revie1-test` (version 2, alias `default-booking/release-2`, 0 transactions; version 1 and its 4 transactions untouched). `revie1` (probably Live) was only listed, never pushed to. No Test listing or Console setting changed.
4. **Docs.** Four decisions (Dev-direct Console until cutover; which emails Sharetribe vs Postmark, replacing the Oct 26 entry; Console texts hold only overrides; coach profile redesign starts now), `go-live-plan.md` (phase 4 timing, hand-run "Help me choose", new "Dev-only Console changes" cutover list), and the Dev-direct rule in CLAUDE.md and tech-constraints.md.

**Files for Regan (outside the repo, `~/Downloads/revie-console-texts/`, not committed)**
- `marketplace-texts-trimmed.json` (90 keys, from 1,397) and `marketplace-texts-keep-or-drop.md` (every kept key and every differing key dropped, with a reason).
- `email-texts-paste-into-dev.json` (21 keys) and `email-texts-notes.md`.

**Findings**
- Release-2 sends **no cancellation emails**: the process has no notification on `transition/cancel` and the booking templates have no cancelled template. The Oct 28 email decision lists Sharetribe cancellation emails to client and coach, which do not exist yet; the second email seen on a cancel was not from the process.
- The coach's "operator accepted" email has **no body for fixed-length sessions** (only hour, day, night branches). Fixing it and adding cancellation emails both need a template change, so a new process version (release-3) on Dev.
- Dev's Console texts differ from the v12.3.0 template in only 85 keys; the other 1,312 were pure copies that were hiding repo changes.

**What's next**
- Regan: paste the trimmed marketplace texts and the email texts into Dev's Console; run scenario 5 of the test script on Render.
- Decide: build release-3 (coach body, cancellation emails) before the Postmark module.
- Several `EditListingPricingForm.priceVariant.*` texts still say "extension"; variants are now different session lengths.

**Blocked / needs a decision**
- Approval to publish is off in Dev and on in Test; confirm the intended value (listed in the cutover list).

---

## HANDOFF — 2026-10-28 (calendar sessions: release-2 on enable, session lengths, invite, wording, cancel panel)

**Branch / PR:** `calendar-sessions-wording`, one PR, not merged. It also carries the two doc commits from the closed docs branch that missed PR #7 (the "Console cannot pin a listing type" corrections and the Oct 27 handoff).

**Test results that prompted this (Regan, on Render):** happy path and slot-taken behave; cancel worked (calendar event removed, Stripe refunded) but gave no confirmation and left the buttons up; the page still said "booking request"/"declined". Scenarios 2 and 4 earlier ran through localhost checkout with Render's sweeper and webhooks doing the work, so the fast browser path has now only been run for scenarios 1 and 3.

**What changed**
1. **New listings land on release-2.** `enableListing` writes `transactionProcessAlias` from `BOOKING_PROCESS_ALIAS` in the same update as the configuration ids and refuses (503) if it is unset; initiate refuses a calendar listing booked under any other alias. `BOOKING_PROCESS_ALIAS=default-booking/release-2` is in `render.yaml` (Dev). Listing types stay on release-1.
2. **Session lengths.** One Nylas configuration per variant length (`publicData.nylasConfigurationIds`, old single id kept as the 60-minute entry), slots every 30 minutes, availability/booking/cancel/reschedule all resolve through `resolveBookingTarget`, the booking form refetches when the length changes, reschedule refuses a different length. The `length` field is NOT removed (see below).
3. **Every configuration:** title "{listing title} with {coach name}", generic Revie description, Google Meet (Teams for Microsoft grants), Nylas's hosted cancel/reschedule links hidden, URLs pointed at the Revie orders page (Nylas requires `:booking_ref` in them, so it is a query parameter). After a booking is made the event is updated with the client's name and a link to that session's order page (best effort; failures go to Sentry as `nylas-event-description-failed`).
4. **Wording and cancel panel:** "Book a session"; confirm before cancelling stating the refund outcome (full refund over 48 hours, still charged inside), a settled "Session cancelled" state, and the panel hides itself for cancelled or finished sessions. `booking-status` now reports cancelled sessions and the live refund outcome.
5. **Dev data changed (approved):** `scripts/dev-resync-listing.js sync` was run on the Dev Test Session listing only. It now has the new title, Meet, hidden links, 30-minute slots, and `nylasCalendarId`; verified Nylas now offers starts on :00 and :30. `scripts/dev-listing-test-helper.js` break/restore now handle the per-length map.

**Findings**
- **Console marketplace texts shadow the repo.** The app merges `{...en.json, ...hostedTranslations}` and Dev's Console holds a copy of essentially every template key, so changing the value of a stock key in `en.json` does nothing on Dev. This also means the five string changes in PR #6 (customer/provider declined and preauthorized) are not live on Dev. Revie-specific text is on new keys; stock keys are in the Console list below. Email texts work the same way.
- Nylas requires `:booking_ref` in `cancellation_url` / `rescheduling_url`.
- Cancel failing earlier was almost certainly localhost having no `DATABASE_URL`, not release-2.

**Console marketplace texts to change in Test, then copy to Dev** (values equal the repo's `en.json`):
- `TransactionPage.default-booking.customer.accepted.title` → You're booked.
- `TransactionPage.default-booking.customer.declined.title` and `...customer.expired.title` → That one didn't go through, and you haven't been charged. Pick another time and we'll get you booked.
- `TransactionPage.default-booking.customer.preauthorized.title` → Confirming your session… and `...preauthorized.extraInfo` → the repo text.
- `CheckoutPage.default-booking.title` → Complete your booking
- `OrderPanel.ctaButtonMessageBooking` and `BookingDatesForm.requestToBook` → Book a session
- `TransactionPage.ActivityFeed.default-booking.accepted`, `.declined`, `.expired`, `.preauthorized` → the repo text
- `InboxPage.default-booking.preauthorized.status` → Confirming; `.accepted.status` → Booked; `.declined.status` → Didn't go through
- Coach side: `TransactionPage.default-booking.provider.declined.title`, `...provider.preauthorized.title` → the repo text
- Console **email texts**: `BookingAcceptedRequest.Subject/Title/DescriptionFixed`, `BookingExpiredRequest.Title/Subject` (no process push needed).

**What's next**
- Regan: add nothing to Render if the Blueprint syncs; otherwise set `BOOKING_PROCESS_ALIAS=default-booking/release-2` on `revie-dev`. Change the Console texts. Run scenario 5 of the test script on Render, including whether Meet creation breaks booking.
- Remove the Dev `length` field only after Regan approves the exact change (listed in the PR conversation).
- Friendlier checkout network-error message and a safe retry (analysed, not built).
- Coach emails still say "booking request accepted on your behalf" and lack a fixed-length branch.

**Blocked / needs a decision**
- Whether a failed Google Meet creation fails the whole booking is unknown until one test booking.

---

## HANDOFF — 2026-10-27 (release-2 test results; cancellation investigation)

**Test results on Dev (Regan ran them):** happy path and sweeper scenarios passed. Slot-taken and forced-failure scenarios passed functionally (Stripe payment cancelled, Sentry alerted) but the customer's order page still read as "declined"; probably the activity-feed line "The booking request was declined." rather than the new title, to be confirmed. Both runs of `break` and `restore` on the Test Session listing worked and `status` confirmed it was restored. **Customer cancel failed** ("Something went wrong. Please try again shortly.").

**Findings (nothing was changed; no fixes made):**
- Release-2 did not break cancellation: `transition/cancel` is identical to release-1 (operator, accepted to cancelled, full refund), and the cancel panel only checks for the ACCEPTED state, which release-2 did not change.
- Nylas accepts our cancel call's authorisation: a cancel of a nonexistent booking id returned 404 "Booking not found", not an auth error. So the failure is for a real booking or earlier in our endpoint. The exact status was not readable from here (no Render/Sentry access); it is in the browser's Network tab for `cancel-booking`, and in Sentry as `local-api-request-failed`.
- The cancel endpoint takes the Nylas configuration id from the listing's current value, so a cancel attempted while the listing was broken for scenario 4 would fail with this same message.
- Hosted Nylas cancel/reschedule links come from `scheduler.cancellation_url` / `rescheduling_url` (default book.nylas.com); `hide_cancellation_options` and `hide_rescheduling_options` are both false on the Dev configuration. They cannot work (private configuration) and change nothing in Sharetribe.

**Next:** get the status of the failing `cancel-booking` request, then fix; then turn off the hosted links in the same configuration change as event title and Google Meet.

---

## HANDOFF — 2026-10-27 (release-2 pushed to Dev)

**Branch / PR:** `docs-release-2-rollout`, docs and one helper script only. PR #6 (the recovery code) is merged and live on Render dev.

**Corrections and follow-up (later the same day)**
- **Console cannot point a listing type at release-2** (it only offers default processes), so the Console step below is void and the "listing type points at release-2" wording in this entry, `decisions.md`, `tech-constraints.md` and `CLAUDE.md` was wrong; corrected. Listing types stay on release-1 everywhere, so a Test to Dev copy is harmless again.
- Regan approved it and I ran `use-release-2` on the Dev "Test Session" listing (`6aa17447-...`) and nothing else. `status` before: `default-booking/release-1`; after: `default-booking/release-2`.
- Added the `revie1-dev` flex-cli note to `CLAUDE.md`.
- Open: how NEW listings get release-2 before the Dec 14 cutover (plan given in chat, not built).

**What changed**
- **Pushed process release-2 to Dev only** (`npx flex-cli`, marketplace `revie1-dev`). First validated locally with `flex-cli process --path` (it parsed the file and described exactly the intended machine), and confirmed Dev's live version 1 was identical to the file I edited from. Output: `Version 2 successfully saved for process default-booking`, then `Alias default-booking/release-2 successfully created to point to version 2.` `process list` now shows version 2 (`release-2`, 0 transactions) and version 1 (`release-1`, 4 transactions). Pulled version 2 back and confirmed it matches git (the server drops comments and stores templates with CRLF line endings). **Nothing was pushed to Test or Live.**
- Corrected the Dev marketplace id in `tech-constraints.md`: flex-cli needs `revie1-dev` (`revie_dev` is only the display name). `CLAUDE.md` still calls Dev `revie_dev` in several places; those are display-name uses and left alone.
- Recorded the decision that Dev's listing type points at release-2 on purpose and must never be overwritten by a Test to Dev copy. Added the same rule to `tech-constraints.md` and `CLAUDE.md`.
- Wrote `docs/test-script-booking-recovery.md`: four scenarios in plain steps (happy path, browser never reports, slot taken, forced failure), each with what the client, coach, Stripe test mode and Sentry should show.
- Added `scripts/dev-listing-test-helper.js`: a Dev-only helper (`status`, `break`, `restore`, `use-release-2`, `use-release-1`) so Regan can force a failure on one listing and undo it. Every change needs `--yes`; the original configuration id is saved outside the repo and never overwritten.

**Found while preparing**
- **A new transaction uses the listing's own `transactionProcessAlias`**, not the listing type's. Both Dev listings say release-1. Changing the listing type in Console only affects listings created afterwards, so the existing "Test Session" listing must be switched separately.
- A deliberately invalid Nylas configuration id returns a clean 404 from Nylas, which recovery treats as permanent (one attempt, no retry). That is the safe forced failure; the retry path stays covered by the automated tests only.

**Not done / needs Regan**
- **Console (Dev):** point the Signature Session listing type at `default-booking/release-2` (steps in the chat reply). I'll verify it by reading the hosted config afterwards.
- **Switch the existing listing:** `op run --env-file=.env -- node scripts/dev-listing-test-helper.js use-release-2 --listing 6aa17447-bd2d-4465-9a24-38498e5daa62 --yes`. I did not run it: changing a Dev listing needs Regan's go-ahead. The break and restore round trip was also not run for the same reason, so those two write paths are untested; only the guard and `status` were exercised.
- Run the four scenarios; nothing is proven end to end until then.

**What's next**
- After the scenarios pass: session lengths (decided), the coach confirmation email fix, working hours, coach onboarding.
- Release-2 to Test and Live is a deliberate step at cutover, not before.

---

## HANDOFF — 2026-10-27 (payment-failure recovery)

**Branch / PR:** `payment-failure-recovery`, PR open to `main`, not merged. Process release-2 is **not pushed to any environment**.

**What changed**
- **Server owns create-booking after payment** (`server/api/nylas/bookingRecovery.js`). Postgres claim so only one worker acts; up to two attempts (transient failures retried, "slot taken" not); about 10 seconds' grace for a late `booking.created` webhook; then `transition/operator-decline` and a Sentry error (code `nylas-booking-failed-declined`). A webhook that lands after a decline cancels the orphaned Nylas booking. `createBookingEndpoint.js` now only proves the caller is the customer and hands over.
- **Sweeper** (`server/jobs/`): every 60 seconds, handles paid-but-unconfirmed bookings older than 3 minutes. Starts from `server/index.js` once the schema is ready. `DISABLE_BACKGROUND_JOBS=true` turns it off.
- **`resolveBookingTarget(tx)`** in `manageBookingShared.js` is now the one place that picks a booking's Nylas configuration. Session lengths will change only that.
- **Pricing hole closed** (`server/api-util/bookingVariantCheck.js`, called from `transactionLineItems`): a fixed-length booking is refused if its price variant is missing, unknown, or the wrong length.
- **Process release-2 in `ext/`**: no provider accept/decline, no "new booking request" or "declined on your behalf" emails; the client's failure email and the expired email now have real text for fixed-length sessions (they rendered none).
- **Client**: customers see "Confirming your session…" and the page polls (stops after 5 minutes); coaches get no Accept/Decline (unless an old release-1 transaction still allows it), no inbox badge, neutral wording.
- Repaired `docs/decisions.md`: my earlier edit had inserted an entry into the header sentence. Added the Oct 27 "slots every 30 minutes; no length filter" decision.

**What passed**
- Server tests 346 (was 295; +51), client tests 1,119 including new ones for the poll hook and coach buttons. `format-ci` clean. One Inbox snapshot updated: the coach's notification dot and "action needed" label disappear for a paid-but-unconfirmed booking, as intended.
- Against the real Dev services: the sweeper's Integration API query runs; `loadTransactionAsOperator` returns the transaction, listing, booking and the customer's email; `resolveBookingTarget` reads the real variant name from the transaction; the real `ensureBooking` on a real settled transaction touches nothing; the pricing check behaves correctly on the real Dev listing.
- Sharetribe's documentation says `stripe-refund-payment` "supports both cancelling a PaymentIntent that has not yet been captured" and refunding a captured one.
- Three of Dev's four transactions ended in `transition/expire`: the old failure mode did happen during earlier testing.

**What did NOT pass or was not run (needs Regan)**
- **Stripe test-mode check** that `operator-decline` cancels the authorisation, and every end-to-end scenario (bad `NYLAS_API_KEY` then pay with 4242; close the tab right after paying; block the calendar after picking a slot; happy path): all need a logged-in client, `flex-cli`, and the deployed service, none of which I have.
- **The SQL was never run against a real Postgres** (none available locally). It uses plain `INSERT ... ON CONFLICT ... WHERE ... RETURNING` and `$n::int * interval '1 second'`. After the first deploy, check Render's logs for `[nylas-db] booking mapping table ready` and no `schema init failed`. The two-worker race is tested only against a stand-in with the same semantics.
- The process EDN was checked for balanced brackets only; `flex-cli` will validate it on push.

**Rollout, in this order**
1. Merge the PR so Render dev deploys the code. Check the schema log lines above.
2. Set `REACT_APP_SENTRY_DSN` in Render (a redeploy is needed) and add a Sentry alert rule on the tags `nylas-booking-failed-declined`, `nylas-decline-failed`, `nylas-orphan-booking-cancelled` to email Regan.
3. Install `flex-cli` and log in. Push to **Dev only**: `flex-cli process push --path ext/transaction-processes/default-booking --process default-booking -m <dev marketplace>`, then `flex-cli process create-alias --process default-booking --version <n> --alias release-2 -m <dev marketplace>`. (Check `flex-cli process --help`; I couldn't run it.)
4. In Dev's Console, point the Signature Session listing type at `default-booking/release-2`. This deliberately breaks the "change Test, then copy forward" rule, because Test must not get release-2. **A later Test→Dev copy of the listing types would silently put it back to release-1.**
5. Run the scenarios above with the 4242 test card.

**What's next**
- Session lengths (decision recorded): the resolver is ready; needs per-length Nylas configurations, 30-minute slot starts, and removing the `length` field.
- Email fixes for the coach's confirmation, then working hours, then coach onboarding.
- Release-2 for Live happens at cutover, after Extend.

**Blocked / needs a decision**
- Nothing blocks the merge, but nothing is proven end to end until step 5 above.

---

## HANDOFF — 2026-10-27

**Branches / PRs:** PR #4 (`button-token-menu-label`) open. This docs branch is separate.

**What changed**
- **PR #4:** removed the hardcoded maroon from the primary button so `--colorPrimaryButton` drives it (Dev's hosted `primaryButton` confirmed `#310416`; verified by changing the variable and watching the button change). The topbar overflow "Menu" label is now off-white on maroon with a lavender hover underline, done in `revieTokens.css` so the core `LinksMenu.module.css` is untouched. Checked at 1024px with an injected element; the label can't be seen organically because the single custom link fits.
- Added the "Session lengths use Sharetribe price variations" decision and recorded the investigation in `tech-constraints.md`.

**Plan: session lengths (not built)**
- **Needs one Nylas configuration per length.** Probed: Nylas rejects a duration parameter on a private configuration's availability, and a booking must match a slot from the same configuration. Store `publicData.nylasConfigurationIds` keyed by length (keep the existing id as the 60-minute entry).
- **Server:** `scheduler.js` takes a duration per configuration; `enableListing.js` syncs one per distinct variant length (and again when a coach edits variants; lazy creation as a fallback); the availability endpoint takes `priceVariantName`, validates it against the listing's variants and uses that length's configuration; booking, cancel and reschedule resolve the configuration from the transaction's variant through one function (`loadCalendarBookingTransaction`).
- **Enforcement:** at initiate, check that the booking's length equals the variant's length, that the variant name exists (no silent fallback to the base price), and the working-hours and notice rules on start and end.
- **Client:** `NylasBookingForm` refetches slots when the variant changes; the browser-side `slotMatchesVariant` filter becomes redundant. The reschedule picker uses the booked length.
- **Build order:** payment-failure recovery first, but it should call one resolver, `resolveBookingTarget(tx)` (configuration, start, end, length), instead of reading `configurationId` directly. Variations then only change that resolver, so neither piece is reworked.

**What's next**
- Merge PR #4. Then payment-failure recovery, email fixes, working hours, session lengths.
- Regan: set `REACT_APP_SENTRY_DSN` in Render; create the Postmark account.

**Blocked / needs a decision**
- Slot step: Nylas starts on the hour (`round_to: 60`). A 90-minute session on the hour wastes 30 minutes, and Live has 45 and 75 minute sessions. Decide whether starts should be every 30 or 15 minutes.
- Dropping `length` removes the "Session Length" search filter. Sharetribe can't filter on a variant's length, so there will be no length filter. Decide if that is acceptable.
- Live has no 120-minute sessions today; the longest is 90.
- The Zapier zap into Webflow may map `length` or `timezone`; unverified, check it before removing `length`.

---

## HANDOFF — 2026-10-26 (second session)

**Branch:** `revie-design-tokens`, pushed to PR #1 (not merged).

**What changed**
- Applied the topbar loop fix: cherry-picked Sharetribe's `be151ebbd` (kept their authorship; trimmed the unrelated entries from the `CHANGELOG.md` conflict) and restored the nav label letter-spacing. Tested on the dev server at 375px, 1024px and 1280px, plus a phone-to-desktop resize without reload: console clean on every load, nav measured correctly.
- Added two decisions: booking failure after payment releases the hold; emails split between Sharetribe and Postmark.
- Recorded in `tech-constraints.md`: coaches can accept a not-yet-confirmed booking; several Sharetribe email templates have no body for `fixed` bookings.
- Opened a separate PR from `main` to Prettier-format the 6 Nylas files failing `format-ci` (no logic changes).

**Plans delivered (not built)**
- Payment-failure recovery: server-owned retry, decline via the existing `transition/operator-decline`, Sentry alert, sweeper for closed tabs, new process version for Dev, client changes. See the chat reply for the test plan.
- Emails: copy for each template, a template fix for `fixed` bookings, a notification on `transition/cancel`, and a Postmark module under `server/email/`.

**What's next**
- Merge PR #1, then check checkout, inbox, settings and the listing editor while logged in on `revie-dev`.
- Build payment-failure recovery first (phase 2), then the email template fixes, then working hours.
- Regan: set `REACT_APP_SENTRY_DSN` in Render (not pasted anywhere); Console `primaryButton` to `#310416` via Test; create the Postmark account and verify the sending domain.
- Remove the hardcoded primary ground from `Button.module.css` once Console is confirmed.

**Blocked / needs a decision**
- Whether Sharetribe's Test and Live environments accept a CLI process push (needed to roll out the new process version). Unverified.
- A support email address for the email footers.
- Cancellation emails: Sharetribe can only send them when a transition runs, so a late cancellation (inside 48 hours, no transition) needs Postmark. Decide whether to send all cancellation emails from Postmark for one consistent voice.
- Whether any coach sells sessions longer than 60 minutes (the `length` field).

---

## HANDOFF — 2026-10-26

**Branch:** `revie-design-tokens`, pushed. **PR #1** open to `main` (not merged).

**What changed**
- Committed and pushed the whole branch (6 commits, 36 files) and opened PR #1. Checked first: production build compiles, 295 server tests pass, Prettier clean on changed files.
- Added the "Working hours are one schedule per coach" decision and pointed CLAUDE.md at `docs/go-live-plan.md`. Working hours are approved but **not built**.
- Audits (read-only), recorded in `docs/tech-constraints.md`: what happens when booking creation fails after payment; the `length`/`timezone` listing fields; which emails exist.
- Added a CLAUDE.md note: `gh` defaults to the upstream repo, so always pass `--repo regan-revie/revie-dev`.

**Topbar render loop: root cause found, fix proposed, NOT applied**
- Cause: below 1024px the desktop topbar is `display: none` but still mounted. `PriorityLinks` measures link widths there, gets 0, treats 0 as "not measured yet", and re-runs forever. Measured: 369,121 effect runs in about 15 seconds at 299px wide; 2 runs at 1280px. Affects every phone and tablet visit, on every page, in production too (same code).
- It was never about fonts or letter-spacing. My earlier theories were wrong; the pane width at each test was the variable.
- Fix: Sharetribe already fixed it upstream in `be151ebbd` (14 lines in `PriorityLinks.js` and `CustomLinksMenu.js`). Tested temporarily on dev: quiet at 375px, and the nav measures correctly after resizing to desktop. Reverted; awaiting approval.
- The tracking I removed from the PriorityLinks labels was an unnecessary workaround. It can be restored with the fix.

**What's next**
- Approve the upstream loop fix, then apply it (cherry-pick `be151ebbd`).
- Step 5, **waiting on Regan**: once Console's `primaryButton` is `#310416` in Test and copied to Dev, remove the hardcoded maroon ground from `Button.module.css`.
- Booking-path colour fixes (date picker 1.62:1, WeeklyCalendar greys), then the rest of the 68 pairings.
- Payment-failure recovery (never cut, per the plan): a retry/reconciliation path plus an alert.
- Working hours build, then coach onboarding UI, per the plan.
- Email gaps: a cancellation email (none exists), a rewritten "new booking" email for coaches, reminders, and an email provider.
- Decide the Live `timezone` / Dev `length` fields (`length` is not tied to booking duration).

**Blocked / needs a decision**
- Primary colour in Console (above).
- Merging PR #1 redeploys the dev service. The loop is still present at <1024px until the fix is applied.
- `yarn format-ci` fails on 6 existing Nylas files; CI will flag it regardless of this PR.
- Topbar "Menu" overflow label (`LinksMenu.module.css`) was not restyled for the maroon bar and reads dim.

---

## HANDOFF — 2026-10-20

**Branch:** `revie-design-tokens` (not pushed)

**What changed**
- Set up `docs/` as the shared source of truth with the planning project: `decisions.md`, `tech-constraints.md` (checked against the repo and corrected), `brand.md` (merged from the old `brand-tokens.md`), this changelog. TT Commons licence moved to `licenses/` so it doesn't sync. CLAUDE.md gained "Working with the planning project".
- Added the design-token layer (`src/styles/revieTokens.css`): maroon topbar with cream wordmark, all-caps nav, pill buttons, cream page surfaces, brand logos.
- Fonts are now TT Commons Pro, Bio Sans and Schibsted Grotesk, self-hosted as woff2. Inter and Sharetribe's hosted Inter are gone. Checked in the browser: both Bio Sans faces load (HTTP 200) and body text renders in Bio Sans.
- Bio Sans only has Regular (400) and Bold (700): weight 500 renders as 400, 600 as 700, italics are the browser's slant.
- Buttons now follow the "Colours follow the brand guidelines" decision: primary maroon with off-white label, secondary lavender with maroon label, pink hover. The primary ground is set in `Button.module.css` because Console injects `#dcabf5` inline and overrides the token. **Uncommitted.**
- Audited colour pairings across 295 CSS files: 68 explicit pairs are not approved (full list was sent separately; not in the repo). Not fixed yet.

**What's next**
- Decide on the working-hours plan (below), then build it.
- Coach onboarding UI for calendar booking does not exist (nothing calls `/api/nylas/connect` or `/enable-listing`). Needed before go-live.
- Booking-time enforcement of working hours and notice period (currently only applied when listing slots).
- Fix the non-approved colour pairings, starting with the date picker (off-white on lavender, 1.62:1) and `WeeklyCalendar` greys.
- Set Console `marketplaceColors.primaryButton` to `#310416` (it is `#dcabf5`). Make the change in Test and copy forward.
- Push the branch so the planning project can see `docs/`.

**Blocked / needs a decision**
- **Render loop in the topbar (`CustomLinksMenu` / `PriorityLinks`)**: `Maximum update depth exceeded`, intermittent and sensitive to text widths. Tracking on the PriorityLinks labels triggered it with Bio Sans, so those labels are all-caps without tracking. Not patched (core template file). Re-check the console after any topbar font or typography change.
- Working hours: one schedule per coach, stored on the user profile, reusing the template's plan form. Needs Regan's go-ahead.
