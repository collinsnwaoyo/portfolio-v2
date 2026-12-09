# Case study images (delivered 9 December)

All files are in `public/images/case-studies/<slug>/`, as JPG. Convert each to AVIF and WebP at the size it displays, 2x where the source allows, with explicit width and height. The blocks currently render placeholders and have no image fields, so add an image field to each block type below and wire these files in. Every image is anonymised or approved for public use.

## Block to file

| Case | Block | Files | Frame |
| --- | --- | --- | --- |
| ai-scoping-workbench | Stepper (sticky screen), in step order | step-intake, step-synthesis, step-review, step-breakdown, step-estimate, step-publish | Browser |
| race-day-companion | Opener triptych | before (racecourse map), during (racecard), after (leaderboard) | Phone |
| reporting-system | Image slot where the before/after slider was (see gaps) | after-reports (main), reports-list, report-output | Browser |
| employee-relocation | Image slot where the before/after slider was (see gaps) | assignment-detail, assignments-list | Browser |
| stradha | Signature voice sequence, in order | voice-1 (coffee, dietary question), voice-2 (filtered options), voice-3 (pastry suggestion), voice-4 (total and ETA) | Phone |
| stradha | Split | guest (left), restaurant (right) | Phone / Browser |
| stradha | Gallery, full bleed, zoomable | wireframe-flow (6000 x 1176) | None |
| liveable | Tall scroll | landing-long | Phone |
| alphagaps | Opener image-led | homepage-browser | Browser |
| alphagaps | Gallery | homepage, inner-page, identity, mobile | None |
| bible-match | Opener image-led | characters (the character sheet) | None |
| bible-match | Gallery: the finished product | product-1 to product-4 | None |
| agency-rebrand | Gallery | type-specimen, palette, mockups, identity | None |
| nestwell | Gallery, after opener | dashboard | Browser |
| nestwell | Cards ("Four decisions"), per item | dashboard, messages, tenant-detail, properties | Browser |

Nestwell's four screenshots were captured from the live public demo (nestwell-mocha.vercel.app) with Playwright at 1440x900, 2x device scale, then downsampled to 1440px wide. All on-screen names, emails, phone numbers and the bank account are synthetic (reserved `@example.com` domain, duplicate phone numbers across unrelated tenants, sequential placeholder account digits); the demo's own data resets nightly.

## Gaps (do not invent images for these)

- reporting-system and employee-relocation: there is no genuine "before" screen in the files. Render these blocks as a two-image gallery of the files above instead of a before/after slider, and drop the slider caption until Collins supplies a real before image.
- bible-match "from sketch to set" gallery: no sketch files yet. Leave that block out until Collins supplies them.
- relocation opener ("before" picture of disconnected tools): no image. Use a text-only statement opener.
- design-system gallery: still left out, as before.
