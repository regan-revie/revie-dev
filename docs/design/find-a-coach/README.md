# Find a coach page design (approved; built Dec 17, 2026)

Copy of the canvas **"Revie find a coach — desktop & phone"**, the V3 boards (https://claude.ai/artifact/Pfq3xwqxPt3GrDkbzhGZft),
saved so the build and later jobs have it in the repo. Open any `.dc.html` file to read the markup; the
values (colours, sizes, spacing, radii, weights) in the inline styles are the spec.

| File | What it is | Built in |
|---|---|---|
| `project/CoachFirst.dc.html` | Desktop: the maroon band with both questions, the headline, one card per coach | `src/containers/FindACoachPage/` (`ChooserBand`, `CoachCard`, `FindACoachPage`) |
| `project/CoachFirstPhone.dc.html` | Phone: both questions as labelled chartreuse buttons, the cards | same (the 761px breakpoint) |
| `project/CoachFirstVisit.dc.html` | First visit, nothing picked: "Meet a few of our coaches available this week." and the hint | `FindACoachView`, first-visit branch |
| `project/CoachNoMatch.dc.html` | Greyed lived-experience chips and the "nobody has that for this goal" notice | `experienceChipDisabled`, `resolveResults` in `findACoachHelpers.js` |
| `project/MoreFilters.dc.html`, `PhoneMoreFilters.dc.html` | The "More filters" dialog and its phone sheet | `MoreFilters.js` |
| `project/NextSession.dc.html`, `NextSessionPhone.dc.html` | "Your next session" strip for a signed-in client | **not built** (needs a second query; see the HANDOFF of 2026-12-17) |
| `project/canvas.json` | Where each board sits on the canvas, and the canvas notes | |

Notes for reading the files:
- Coaches, copy, prices, dates and reviews in them are made up. Real data replaces them.
- `/_blob/...` image and font URLs do not load outside the canvas. The repo's own fonts, icons and `CoachPhoto` are used.
- The files use the canvas's own `<x-dc>` / `<sc-if>` / `{{hole}}` syntax, not React.
- The canvas's older boards (V1, V2) were not saved; only V3 is the spec.

Try the built page without an account at `/styleguide/c/FindACoachPage/CareerGrowthWithADHD/raw?bare=1`
(also `TwoGoalsPicked`, `FirstVisitNothingPicked`, `ExperienceHasNoMatch`, `FewerThanThreeCoaches`, `DatesStillLoadingState`;
filters can be added to that address, e.g. `&goal=career&with=adhd`). Where the build departs from the
canvas, and why, is in the HANDOFF of 2026-12-17 in `docs/changelog.md`.
