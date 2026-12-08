# Case study build brief (from 8 December)

Written 7 December. Read this, docs/AS_BUILT_SPEC.md and CLAUDE.md before starting. Work on a new branch `case-studies` cut from main after the pending text fix has merged. Nothing merges to main without Collins's approval on a preview.

## What gets built

1. A block-based case study page that replaces the fixed Nestwell template (four stats, four rules, build log, three numbers).
2. Eleven case study pages filled with the approved copy.
3. Clay covers for every tile in the Case studies grid.
4. The five motion clips wired into the TV in "My work", with live captions.

Interaction polish (nav, magnetic button, tilt, Lenis, back to top) is not part of this branch.

## Sources (read, do not rewrite)

- Copy lives in `docs/copy/` as three Markdown exports of the Claude docs below (rest-of-portfolio.md, featured-four.md, treatments.md). Read those files; the URLs are for reference only and may not be reachable from here. If `docs/copy/` is empty, stop and say so.
- Where the copy and the decisions in this brief disagree, this brief wins. The treatments doc is older: ignore its numbers (Design System 35%, race day and relocation figures, "units sold"). Drop any line in square brackets; those are editor notes, not copy. Bible Match never says "sold" on the page; where the outcome prose says the first run "sold through", write "ran out".
- Copy, final: three Claude docs. Map each labelled part ("Opener", "Meta row", "Prose: Context", "Stat row", "Pull quote", "Stepper", "Split", "Gallery", "My role") to the block of the same name.
  - Liveable, AI Workbench, Stradha, Design System: https://claude.ai/artifact/EXmF9yoQsNa6QVu4GUr63N
  - Nestwell, Race day, Employee relocation, Reporting system, Bible Match, AlphaGaps, Agency rebrand: https://claude.ai/artifact/2kuJupr7kV6qSarppBG3jL
  - Block list and per-case treatments: https://claude.ai/artifact/6QgHWpHM2MRgmCuet1xjsu
- Business verification has no page. It stays a grid tile only.
- Covers prototype (approved): `docs/prototypes/covers/index.html` with its `img/` folder. Hosted copy: https://claude.ai/artifact/HtwtfTEQKh1AGyyU3PyLdF
- Clips, rendered: `../Portfolio V2 - clips/clips/liveable-remotion/out/` (nestwell, liveable, workbench, stradha, design-system, each 1920x1080 and 1080x1920 MP4). Captions come from each clip's voice transcript in `../Portfolio V2 - clips/clip-kits/<clip>/voiceover/script-as-recorded.txt`; Nestwell's word timings are in `assets-source/clips/nestwell/captions.json`.

## Decisions already made (do not reopen)

- AlphaGaps is named. The agency rebrand is titled as "a digital transformation consultancy"; the existing images that show its mark can stay.
- Stradha may be public.
- Reporting system: sector is power systems; the decision framework table is filled in the doc.
- Bible Match: say "produced", never "sold". No publisher named.
- Never name the Thai restaurant client.
- No em dashes anywhere in copy or UI text.
- Liveable: "300+ people signed up", never "listings".
- Design System: no "35% faster", no quoted figure for design hours.

## Block template

Build each block as its own component under `components/CaseStudy/blocks/`, driven by data in `content/caseStudies.ts` (one entry per case, an ordered `blocks` array). Blocks: Opener (statement, number, timeline, image-led, triptych, before, motion), MetaRow, Prose, PullQuote, StatRow, Stepper (with optional sticky screen), Split, ThreeColumn, Gallery (with zoom), BeforeAfter (slider), TallScroll (page scrolling in a frame), Specimen (live component with switches, Design System only), Timeline, Table, MyRole, NextCase. Each case sets its own `accent` token; the page reads it through a CSS custom property, the same way ScrollTheme sets `--theme-*`.

Reuse the existing reveal system (motion/reveal.ts, group[0] triggers, idle fail-safe). No new motion library.

## Images

- Anonymised screens are in Figma file rrC0isYSJ4St7KfMZ8Q72Q, page "Portfolio" (68:11596). Export at 2x. Already anonymised in Figma on 6 and 7 December: AI Workbench frames 182:61662 to 182:64786; race day phone screens in section 71:23609 (event renamed "Spring Meeting", sponsor mark hidden, gold swapped to coral #E8613C); reporting frames 86:110437 to 86:111829 ("Northgate Power", neutral mark); relocation frames 86:94764, 86:95039, 86:95096, 86:95156, 140:68966, 140:70472, 290:126178 ("waypoint").
- Stradha screens: Figma file MZ8IhQqZ18ggZz8rdIcjuB (Consumer App 0:1, Restaurant Admin 1:130259).
- Do not use the old-site images for AI Workbench, reporting or race day: they show real client names.
- Design System: its old gallery images show real client brands. Use the code-built Specimen and the token diagram instead, and leave the gallery out until Collins supplies palette-swapped images.
- If you cannot reach Figma from here, do not stop and do not invent images. Give every image slot a neutral placeholder at its final aspect ratio, and write `docs/IMAGE_MANIFEST.md` listing each slot: case, block, file name you expect under `public/images/case-studies/<slug>/`, the Figma node or old-site image it should come from, aspect ratio and device frame. Collins will fill the folder; the pages must pick the files up with no code change.
- All images as AVIF and WebP with explicit width and height, lazy below the fold.

## Covers

Masonry: keep the live three-column masonry (two on mobile), where each tile's height comes from its cover's aspect ratio. The prototype's "As it sits in the grid" section is the approved layout. Shapes: wide 4:3 for Nestwell, Liveable, AI Workbench, reporting system, AlphaGaps, the build log and the voice clip; tall 3:4 for race day, relocation, business verification, Bible Match and the compliance app; square for Stradha, Design System, the agency rebrand, Sirjhoe and the CD player. Order, locked by Collins on 8 December (row by row): reporting system, Bible Match, relocation; Nestwell, agency rebrand, AlphaGaps; race day, AI Workbench, business verification; Liveable, Stradha, Design System; Sirjhoe, CD player, compliance app; build log, voice clip. The first row is deliberately work the visitor has not just seen on the TV; the featured five are spread from the second row down. Do not regroup them. Today the grid fills one column before the next, which would stack the featured five down the first column; change it so tiles fill across rows (deal tile i into column i mod 3, and i mod 2 on mobile), keeping DOM order the same as visual reading order for keyboard and screen readers. Inside wide tiles the clay scene scales down about 20% so the devices fit. Filters still work: re-deal the visible tiles when a filter changes. The snippets and the compliance app keep their current covers.

Port the prototype to components: ClayPhone, ClayLaptop, ClayMonitor, ClayBrowser, ClayPack (Bible Match), ClaySlabs (Design System), ClayCard (the business card in the agency rebrand cover). The prototype has all thirteen covers, approved 8 December. Its sections group the featured five for review only; the grid order is the one under Masonry above. Nestwell is a single monitor showing `img/scr-nestwell-desk.jpg`, accent #8A6A45. Ignore `img/scr-nestwell-phone.jpg` if it is in the folder; it is not used. Two more compositions to note: the reporting system is a laptop showing `img/scr-reporting.jpg` (Figma 86:110565, anonymised as Northgate Power), and the agency rebrand is a monitor with the website hero, a phone with two social posts and a business card in front; its screens are built in HTML and CSS, not images, so keep them that way. One clay palette from `--panel`. Each tile sets `--c` to its case accent. Background: the "7% tint" option from the prototype, chosen by Collins on 8 December: each cover is `color-mix(in srgb, var(--c) 7%, #1a1a1a)`, flat, no radial gradient. Drop the other two background options. Cover accents (`--c`), final 8 December: race day #E8613C (the coral from the anonymised screens), Liveable #78B4CC (its aqua), Sirjhoe #F3E6C8 (its cream); every other cover keeps the value in the prototype. Hover motion as in the prototype; with prefers-reduced-motion, no movement. Covers must not add JavaScript beyond the Design System brand cycle; everything else is CSS.

## Grid and clip player on case pages

- Every case study with a page appears in the Case studies grid and links to its page, including the five that also have a disc (Nestwell, Liveable, AI Workbench, Stradha, Design System), so a visitor who skips the TV still finds them. Add the three cases that are missing from the grid today: AlphaGaps, the agency rebrand and the reporting system. Business verification stays a tile with no page.
- On a case page, "Play the 30-second brief" opens the clip in a dialog over the same page and returns focus to the button on close; it never navigates away. Today the Player is wired to Nestwell only: make it take the case's own clip, so each of the five featured pages plays its own video. Pages without a clip do not show the button.

## Clips in the TV

- Encode each clip to H.264 MP4 and VP9 WebM at the TV's display size (not 1920 wide if the TV is smaller), target under 4 MB each, poster frame from the first hold.
- Captions render live over the video from the transcript timings, never burned in.
- Load the clip only when the TV is near the viewport. Nothing from the clips may affect LCP.

## Gates (unchanged)

- `npm run check` and `npm run check:motion` green locally, accepted flakes only (#1, #2, #3, #5).
- Lighthouse budgets: accessibility 100, LCP 2600 ms, JS 225 KB. Do not loosen a budget.
- Do not update any snapshot baseline without asking Collins first, and list exactly which files changed.
- LF line endings. Do not commit review/, scratch-recording/, docs/prototypes/, MORNING_REPORT.md, _debug-repro.mjs or .claude/launch.json.
- Deploy a preview, send Collins the link and a frame of every case page at 1440 and 390, then stop.
