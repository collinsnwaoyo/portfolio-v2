# Image manifest

Status as of the 9 December image drop (docs/CASE_IMAGES.md). Every block
below that has a file now renders the real image, converted to AVIF and
WebP at native resolution with explicit width/height, inside its device
frame (Browser/Phone/None), lazy below the fold via the loading="lazy"
default on every `<img>`. The clay cover screens (content/clayCovers.ts)
are unrelated and unaffected.

## Done

| Case | Block | File(s) | Frame |
| --- | --- | --- | --- |
| AI Workbench | Stepper (sticky rail, 6 screens) | `ai-scoping-workbench/step-{intake,synthesis,review,breakdown,estimate,publish}` | Browser |
| Race day | Opener (triptych, 3 panels) | `race-day-companion/{before,during,after}` | Phone |
| Stradha | Signature (voice sequence, 4 screens) | `stradha/voice-{1,2,3,4}` | Phone |
| Stradha | Split (guest / restaurant) | `stradha/{guest,restaurant}` | Phone / Browser |
| Stradha | Gallery (wireframe flow, zoomable) | `stradha/wireframe-flow` | None |
| Liveable | Tall scroll | `liveable/landing-long` | Phone |
| AlphaGaps | Opener (image-led) | `alphagaps/homepage-browser` | Browser |
| AlphaGaps | Gallery (4) | `alphagaps/{homepage,inner-page,identity,mobile}` | None |
| Bible Match | Opener (image-led, character line-up) | `bible-match/characters` | None |
| Bible Match | Gallery: finished product (4) | `bible-match/product-{1..4}` | None |
| Agency rebrand | Gallery (4) | `agency-rebrand/{type-specimen,palette,mockups,identity}` | None |
| Employee relocation | Before/after → two-image gallery | `employee-relocation/{assignment-detail,assignments-list}` | Browser |
| Reporting system | Before/after → two-image gallery | `reporting-system/{after-reports,reports-list}` | Browser |

## Waiting on Collins

- **Reporting system, before/after gallery**: three files were delivered
  (`after-reports`, `reports-list`, `report-output`), but the gaps note
  called for a *two*-image gallery, since there's no genuine "before"
  screen. I used `after-reports` (marked the main shot) and `reports-list`;
  `report-output` is converted to AVIF/WebP and sitting in
  `public/images/case-studies/reporting-system/` but isn't wired into the
  page. Say the word if you'd rather swap it in for one of the two, or
  want all three shown.
- **Employee relocation opener**: no "before" image exists (disconnected
  tools), so it's now a text-only statement opener per the gaps note.
- **Bible Match, "From sketch to set" gallery**: still a placeholder — no
  sketch files yet.
- **Design system**: still left out entirely, as before — no files in
  the manifest for it.

## Not listed above

Every other block (Prose, PullQuote, StatRow, MetaRow, Cards, Table,
ThreeColumn, Split's text sides, Evolution strip, Timeline, MyRole,
Reflection, Signature's `questionReveal`/`threeAudience`/`printScale`/
`fiveSecondGlance`/`mockupSystem` decorative boxes) is text or a simple
CSS shape with no photographic source — nothing to manifest.
