# Portfolio v2: as-built spec

Dec 3, 2026 · Collins Nwaoyo. Mirror of the Claude doc https://claude.ai/artifact/RqfPhyGpRq7RtQJvciFjm8 (the doc wins if they differ).

## Purpose and status

This is the single source of truth for the portfolio from 3 December 2026. It replaces the original PRD for anything that conflicts, and it describes the site as built, not as first planned. Every Claude Code session reads this, then `HANDOFF.md`, `BEHAVIOURS.md` and `KNOWN_ISSUES.md`, before changing anything.

| Item | Value |
| --- | --- |
| Live URL | https://collinsnwaoyo.github.io/portfolio-v2/ |
| Old site (kept for comparison) | https://collinsnwaoyo.github.io/portfolio/ |
| Repo folder | Documents/Claude/Projects/Portfolio V2 |
| Branch | `main` is live; feature work happens on a branch and merges only after review |
| Stack | Next.js static export on GitHub Pages, GSAP + ScrollTrigger, Web Animations API for the loader |

**Scope freeze.** Nothing new is added until the position-tracking rebuild (Roadmap, step 1) is live and the site has run without a new motion bug for three days. Approved but parked work is listed in the Roadmap.

## Site structure as built

The homepage runs in six sections after the loader, alternating light, grey and dark through one scroll-driven background. Numbered section eyebrows (01 / THE WORK and so on) were removed, and the floating bottom dock was removed.

| Route | What it is |
| --- | --- |
| `/` | Homepage |
| `/?intro` | Homepage with the loader forced (testing and sharing) |
| `/?play=<slug>` | Homepage with a clip player open (TV on desktop, full screen on mobile) |
| `/work/<slug>` | Case study: nestwell, liveable, ai-scoping-workbench, stradha, design-system, plus grid pieces |
| `/writing/<slug>` | Four think pieces (currently stubs) |
| `/404` | Not found |

| Order | Section | Theme | As built |
| --- | --- | --- | --- |
| 0 | Loader | Cobalt | Prototype version B: frames in a square window, portrait last, curtain lifts, face flies into the hero portrait. First visit only; `?intro` forces it |
| 1 | Hero | Light | Top row (location, name, availability, Get in touch). Square portrait centred, settles into a 1-bit dither, hover or tap reveals the photo. Skills band scrolls behind it, centred on the portrait. Mono kicker "A senior product designer who also ships", intro line, cue "Scroll to view my work" |
| 2 | My work | Panel grey | Heading peeks below the fold as a ghost (title 0.46, explainer 0.66 opacity) and scrubs into place. Explainer: "Tap a case for a 30-second walkthrough, in my own voice." TV plays Nestwell muted with captions; sound on when a disc is picked. Five discs: Nestwell, Liveable, AI Workbench, Stradha, Design System. Mobile: disc card carousel and full-screen player |
| 3 | Case studies | Dark | Renamed from "Everything". NDA line, filters (All, Projects, Snippets, Illustration), three-column masonry (two on mobile), 14 pieces. Tiles without a case study say "Walkthrough on request" |
| 4 | What I do | Light | Industry statement, then Design, Build and Proof columns |
| 5 | Think pieces | Panel grey | Four rows linking to `/writing/` |
| 6 | Contact | Light | "Let's build.", email, LinkedIn. CV and Book 30 minutes rows stay hidden until Collins supplies the file and the link |

**Case study page (Nestwell is the template).** Back link "Case studies", title, live product button, "Play the 30-second brief" (opens the shared player as an overlay), meta row (role, stack, engineer, year), hero image, problem, four rules, build, outcome, Next case. The content is thin and is being rewritten (Roadmap, step 3).

## Motion inventory

Every moving thing on the site, with exactly one owner each. Anything not in this table must not move; adding a row needs Collins's approval and a `BEHAVIOURS.md` line with a test.

| Motion | Element | Owner | Trigger | Behaviour |
| --- | --- | --- | --- | --- |
| Loader | Cobalt curtain, square window, counter | `components/Loader/loaderDriver.ts` (inline script, runs before hydration) | First visit, or `?intro` | Window opens at 0ms, frames every 300ms from 150ms, 250ms hold on the portrait, curtain lifts at 1900ms over 1100ms, window flies into the hero portrait, swap in one frame |
| Hero reveal | Kicker, intro, cue | Loader driver | Handover | Kicker rises at +560ms, intro at +940ms, cue at +1300ms |
| Dither settle | Hero portrait canvas | `motion/dither.ts` | 350ms after landing (600ms on return visits) | Photo resolves top-down into a 1-bit dither over 950ms; hover shows the photo in a 72px ring; tap (planned) opens it as a growing circle |
| Skills band | Marquee behind the portrait | CSS | Always | One loop about every 70s, centred on the portrait |
| Background theme | Page background and text colour | `components/ScrollTheme` (single driver) | Section under the 60% line | Cross-fades white, panel grey, dark |
| Ghost scrub | "My work." title and explainer | `motion/` scrub | Scroll from the top until the title reaches 30% | Rises 60px into place and fades to full; reverses on scroll up |
| Reveals | Titles, labels, body, cards, tiles, rows, images | `motion/reveal.ts` | Element enters the viewport | Rise and fade or clip reveal, once; marked `data-revealed` and never hidden again |
| Disc entrance | Five disc stages | `motion/reveal.ts` | Disc row 25% in view | Rise from 140px with a tilt, back-out ease, 0.12s stagger, labels follow |
| Disc spin | Inner disc only | CSS keyframes | Clip playing | One turn per 1.2s, linear, pauses in place, never reverses |
| Disc idle and hover | Disc case | CSS | Idle, hover or focus | Soft float; hover slides the disc out a little, label turns cobalt |
| TV clip | Nestwell clip | `NestwellClip.tsx` (own camera, inside the clip only) | My work in view | Muted with captions; unmute is instant and does not restart |
| Grid hover | Tile cover | CSS | Hover or focus | Ring on all four edges, cover zooms 5%, other tiles dim |
| Case study images | Hero and body images | `motion/reveal.ts` | Enter viewport | Clip reveal, light parallax on the hero image |

Parked behind `motion/flags.ts`: the What I do industry reel and the section exit drift.

## Architecture rules

Most bugs in November came from several systems moving the same element and from saved positions going out of date. These rules prevent both.

1. **One element, one owner.** Outer wrapper does the entrance, middle layer does hover and idle, inner layer does the spin. Never CSS animation and GSAP on the same element.
2. **All page animation lives in `motion/`.** Components mark elements with `data-anim` or `data-reveal`; they do not load GSAP themselves. The clip's own camera is the one exception and may only move things inside the clip.
3. **Hidden states are set before first paint**, in CSS under `html.js`, and only for elements not yet revealed (`:not([data-revealed])`). Reveals animate to the final state and mark the element revealed.
4. **The browser tracks positions, not saved numbers.** After the rebuild in Roadmap step 1, reveals and the background theme use `IntersectionObserver`. No code saves an element's position and reuses it later.
5. **Shared values come from `motion/state.ts`.** No typed-out status strings anywhere else.
6. **Content can never stay hidden.** `motion/failsafe.ts` shows everything in its final state and sets the theme if motion has not started 2.5s after the loader, or if GSAP fails to load.
7. **The loader does not depend on the app.** It runs from an inline script before hydration, using only transform and opacity.
8. **Only transform, opacity and clip-path animate.** No layout reads inside scroll handlers.
9. **Reduced motion** gets final states with no movement everywhere.

## Quality gates and release

Nothing reaches `main` without both local gates green, a code review and Collins's approval of a recording. GitHub's deploy check is deliberately narrower than the local one.

| Gate | Runs where | Covers |
| --- | --- | --- |
| `npm run check` | Locally before every push; a reduced set on GitHub | Types, lint, build, dead links, all behaviour tests, visual snapshots, Lighthouse |
| `npm run check:motion` | Locally only | Every motion test repeated 10 times; timing tests one at a time |
| GitHub deploy check | Every push to `main` | Behaviour tests and Lighthouse. Skips visual snapshots (Windows baselines) and timing budgets (shared runners are too noisy) |

**Budgets:** Lighthouse accessibility 100, performance 85+, best practices 90+; homepage JS ratcheted at 225KB (target 150KB); loader frame gaps under 100ms at 4x CPU and 50ms unthrottled.

**Release steps:**

1. Claude Code works on a branch; every change adds or updates a `BEHAVIOURS.md` line with its test.
2. Both local gates pass. A test that passed before and now fails blocks the change.
3. Claude reviews the diff against `BEHAVIOURS.md` and this spec.
4. Collins checks any changed snapshots and watches a recording.
5. Merge to `main`, push, and watch the deploy to a successful conclusion.
6. Live check on the real site with the browser window visible.

Never loosen a budget or replace a baseline without Collins's approval. A test that only passes on a rerun is a failure, not a flake, until proven in isolation.

## Known issues and open decisions

Two live bugs found on 3 December block sending the site out; both come from saved positions going stale and are fixed by Roadmap step 1. The rest are documented and do not block.

| Issue | Status | Blocks sending? |
| --- | --- | --- |
| Background stays light over Case studies after a jump, so its white heading is invisible | Live bug, measured 3 Dec | Yes |
| Disc entrance starts 4 to 5s late after jumping to the disc row (3 of 10 runs) | Live bug, measured 3 Dec | Yes |
| Full scroll perf budget passes about 3 runs in 5 at 4x CPU (`KNOWN_ISSUES` #2) | Open, local only | No |
| Unthrottled loader frame-gap test flakes occasionally (#3) | Open, local only | No |
| Loader timing tests under-shoot after long test runs (#5) | Measurement issue, local only | No |
| Homepage JS 216KB against a 150KB target (#6); React 72KB, Next runtime 63KB, GSAP 46KB | Ratcheted at 225KB | No |
| Production incident where GSAP never loaded could not be reproduced; covered by the fail-safe (#7) | Closed by fail-safe | No |

**Open decisions for Collins:**

- [ ] Which CV goes on the site (master CV or a tailored version)
- [ ] Booking link for Book 30 minutes, or remove the row
- [ ] Recordings for clips 2 to 5 (scripts are written)

## Roadmap after the freeze

Five steps in order; each starts only when the one before is live and verified. Case study writing (step 3) runs in parallel with Claude Code's work because it touches content, not code.

1. **Position-tracking rebuild.** Reveals, the disc entrance and the background theme move to `IntersectionObserver`; all saved positions are removed. Gate: both live bugs fixed, a jump to every section shows the right theme within 300ms, all gates green, live check passes.
2. **Three days stable.** No new motion bugs on the live site. Then the freeze lifts.
3. **Case study content** (in parallel from now). Rewrite Nestwell with context, the messy starting point, how it was worked out, decisions with screens, the build, a distinct outcome, and next steps. Then Liveable, AI Workbench, Stradha and Design System on the same template, and one redacted cover per grid tile. Gate: benchmark re-score of 40 or more out of 50.
4. **Interaction polish** (approved, prompt written, prototype in `docs/prototypes/interactions-prototype.html`). Balanced header, COLLINS NWAOYO mono wordmark with a blinking cursor, sticky frosted nav, magnetic Get in touch, tilt on case study covers, back to top, smooth scroll, tap-to-reveal on the dither. Seven steps, one at a time.
5. **Finish.** Think piece full text, CV and booking link, clips 2 to 5, JS budget trimmed towards 150KB, test on a real phone, then send with applications.

Until step 1 is live, applications use the old portfolio link.
