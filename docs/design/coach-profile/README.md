# Coach profile page design (approved Nov 18, 2026; built Dec 1, 2026)

Copy of the canvas **"Revie coach profile — desktop & phone"** (https://claude.ai/artifact/MtEug3nUrkef7q8xanbFAi),
saved so the build and later jobs have it in the repo. Open any `.dc.html` file to read the markup; the
values (colours, sizes, spacing, radii, weights) in the inline styles are the spec.

| File | What it is | Built in |
|---|---|---|
| `project/Main.dc.html` | Desktop, signed in, a new coach (no reviews): hero, sessions, story, "Ask her first" | `src/containers/ProfilePage/CoachProfile/` |
| `project/Reviews.dc.html` | Desktop once she has reviews: the rating badge, the periwinkle reviews band | same |
| `project/Phone.dc.html` | Phone | same (the 901px breakpoint) |
| `project/Cards.dc.html` | The two session card kinds (maroon, forest) | `src/components/SessionCard/` (shared; Find a coach will reuse it) |
| `project/Grid.dc.html` | The session grid with three and four sessions | `.sessionGrid` in `CoachProfile.module.css` |
| `project/canvas.json` | Where each board sits on the canvas, and the canvas notes | |

Notes for reading the files:
- Coach, copy, prices and reviews in them are made up. Real data replaces them.
- `/_blob/...` image and font URLs do not load outside the canvas. The repo's own fonts and icons are used.
- The files use the canvas's own `<x-dc>` / `<sc-if>` / `{{hole}}` syntax, not React.
- Canvas note: "Usually replies within a day" needs real data, so **it is not on the built page**.

Try the built page without an account at `/styleguide/c/CoachProfile/WithReviewsAndPhoto/raw?bare=1`
(also `NewCoachNoReviews`, `OneReviewNoScore`, `NoBookableSessions`, `OwnProfileCopyLink`). Where the build
departs from the canvas, and why, is in the HANDOFF of 2026-12-01 in `docs/changelog.md`.
