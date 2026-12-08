# Image manifest

Figma was treated as unreachable from this environment this pass (build
brief's own sanctioned fallback: "If you cannot reach Figma from here, do
not stop and do not invent images"). Every in-page case-study image slot
below currently renders a neutral placeholder (a flat `var(--panel)` box)
at its final aspect ratio and device frame, so every page already reads
correctly and will pick up the real file with no code change once it is
dropped in.

Drop each file at the path listed, at 2x, as AVIF and WebP with explicit
width/height.

The thirteen clay cover screens (content/clayCovers.ts) are done — ported
from the approved docs/prototypes/covers/ prototype into
public/images/covers/ — and are not listed below.

| Case | Block | Expected file | Figma node / source | Aspect | Device frame |
| --- | --- | --- | --- | --- | --- |
| Liveable | Opener (motion) | n/a — built in CSS, no image | — | — | — |
| Liveable | Tall scroll | `public/images/case-studies/liveable/landing-long.jpg` | Figma `rrC0isYSJ4St7KfMZ8Q72Q`, page "Portfolio" (68:11596), Liveable landing frames | 9:19 (tall) | Phone |
| AI Workbench | Stepper screens (6) | `public/images/case-studies/ai-scoping-workbench/step-{intake,synthesis,review,breakdown,estimate,publish}.jpg` | Figma `rrC0isYSJ4St7KfMZ8Q72Q`, frames 182:61662–182:64786 | 4:3 | Browser (sticky rail) |
| Stradha | Signature (voice sequence, 4 screens) | `public/images/case-studies/stradha/voice-{1,2,3,4}.jpg` | Figma `MZ8IhQqZ18ggZz8rdIcjuB`, Consumer App (0:1) | 9:19 (tall) | Phone |
| Stradha | Split (guest / restaurant) | `public/images/case-studies/stradha/{guest,restaurant}.jpg` | Figma `MZ8IhQqZ18ggZz8rdIcjuB`, Consumer App (0:1) / Restaurant Admin (1:130259) | 4:3 | Phone / Browser |
| Stradha | Gallery (wireframe flow) | `public/images/case-studies/stradha/wireframe-flow.jpg` | Figma `MZ8IhQqZ18ggZz8rdIcjuB`, early wireframe pages | 21:9 (full bleed) | None |
| Design System | Opener (image-led) | Left as the code-built Specimen per the brief — no file needed | — | — | — |
| Design System | Gallery | Deliberately left out — brief: "do not build this block until Collins supplies palette-swapped images" | — | — | — |
| Race day | Opener (triptych, 3 panels) | `public/images/case-studies/race-day-companion/{before,during,after}.jpg` | Figma `rrC0isYSJ4St7KfMZ8Q72Q`, section 71:23609 (already anonymised: "Spring Meeting", coral `#E8613C`) | 3:4 | Phone |
| Employee relocation | Opener (before) | `public/images/case-studies/employee-relocation/before-disconnected.jpg` | Figma `rrC0isYSJ4St7KfMZ8Q72Q`, frames 86:94764, 86:95039, 86:95096 | 16:7 | None |
| Employee relocation | Before/after | `public/images/case-studies/employee-relocation/{before,after}-assignment.jpg` | Figma frames 140:68966, 140:70472, 290:126178 ("waypoint") | 16:9 | Browser |
| Reporting system | Before/after | `public/images/case-studies/reporting-system/{before-spreadsheet,after-reports}.jpg` | Figma `rrC0isYSJ4St7KfMZ8Q72Q`, frames 86:110437–86:111829 ("Northgate Power") | 16:9 | Browser |
| Bible Match | Opener (image-led, character line-up) | `public/images/case-studies/bible-match/characters.jpg` | Original print files (no Figma — this one was always print art) | 21:9 | None |
| Bible Match | Gallery: sketch to set (6) | `public/images/case-studies/bible-match/sketch-{1..6}.jpg` | Original sketches/line work/colour rounds | 1:1 | None (masonry) |
| Bible Match | Gallery: finished product (4) | `public/images/case-studies/bible-match/product-{1..4}.jpg` | Original product photography | 4:3 | None (filmstrip) |
| AlphaGaps | Opener (image-led) | `public/images/case-studies/alphagaps/homepage-browser.jpg` | Live: alphagaps.com (public, named — can screenshot directly, no Figma needed) | 16:7 | Browser |
| AlphaGaps | Gallery (4) | `public/images/case-studies/alphagaps/{homepage,inner-page,deck,event}.jpg` | alphagaps.com + brand materials | 4:3 | Browser / none |
| Agency rebrand | Gallery (4) | `public/images/case-studies/agency-rebrand/{type-specimen,palette,mockups,identity}.jpg` | Original brand deliverables (agency not named; its own mark may appear per the brief) | 4:3 | None |

## Not listed above

Every other block (Prose, PullQuote, StatRow, MetaRow, Cards, Table,
ThreeColumn, Split's text sides, Evolution strip, Timeline, MyRole,
Reflection, Signature's `questionReveal`/`threeAudience`/`printScale`/
`fiveSecondGlance`/`mockupSystem` decorative boxes) is text or a simple
CSS shape with no photographic source — nothing to manifest.
