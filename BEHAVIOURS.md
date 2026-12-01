# Behaviours

One line per agreed behaviour, each naming the Playwright test(s) that prove it. A behaviour with no test is marked **GAP** — see the bottom of this file for what was done about each one. This is a merge-gate reference, not documentation of how anything works: read the test file for that.

1. **Loader sequence and timings** — every frame-change timestamp and the curtain/handover start land where the schedule says (first frame at 150ms, one every ~300ms, handover at 1900ms, curtain lift ~1100ms, GSAP signalled before the handover, the window opens within 50ms of taking over from the SSR overlay, the FLIP window closes in on the portrait). `tests/e2e/loader-sequence.spec.ts` (all 6 tests) + `tests/e2e/loader-handover-dither.spec.ts`'s "the window never scales non-uniformly during the FLIP".

2. **First frame is solid cobalt blue** — on a genuinely fresh visit, under 4x CPU + Fast 4G throttle, the first non-blank painted frame is `#2440FF` within a few units of tolerance. `tests/e2e/perf-loader.spec.ts` — "A: the first painted frame on a first visit is solid #2440FF, at 4x CPU and Fast 4G".

3. **No dark theme at any point around the loader** — at scroll 0, the body background/text theme stays white/ink throughout the loader's play-through (forced, fresh, and reload), never flashing dark, with real WCAG contrast. `tests/e2e/theme-loader.spec.ts` (all 3 scenarios).

4. **Scroll, back and hash behave correctly** — a reload lands back at scrollY 0; a direct `#case-studies` hash load and a browser-back from a case study both land on the grid with the correct (dark-section/paper-text) theme applied. `tests/e2e/motion-regression.spec.ts` — "reloading a scrolled page lands back at scrollY 0", "a direct #case-studies load lands on the grid with the dark theme applied", "browser back from a case study returns to the grid with the dark theme applied".

5. **My work ghost scrub** — the title/explainer sit as a 0.2-opacity, 60px-offset "ghost" at scroll 0, scrub (not trigger) up to fully revealed by the scrub's own end point, and return to the ghost state on scrolling back up. `tests/e2e/mywork-ghost-scrub.spec.ts` (all 3 tests).

6. **Reveals never stay stuck hidden** — discs specifically are checked across 60 cold loads at two widths (0% failure required); an instant jump straight to the bottom of the page still reveals every tile/card/row it passes; below-the-fold targets are confirmed hidden pre-paint (not the same claim, but the complementary half of "reveals behave correctly"). `tests/e2e/disc-reveal-reliability.spec.ts` + `tests/e2e/motion-conflicts.spec.ts` — "G: an instant jump to the bottom of the page reveals every tile, card and row" + `tests/e2e/motion-regression.spec.ts` — "below-the-fold body/card/disc/tile/row reveal targets are not visible at first paint". Generalizing "never stuck" to tiles/rows/body under a realistic *gradual* scroll (not an instant jump, not disc-specific) was a **GAP** — see below.

7. **Discs are visible and never vanish** — all five are present, sized, and opaque after their reveal; stay opaque after scrolling away and back; stay correctly sized (never collapsed) at narrow desktop widths. `tests/e2e/no-nested-scrollbars.spec.ts` — "all five discs are visible after their reveal" + `tests/e2e/motion-regression.spec.ts` — "desktop discs stay opacity 1 after their reveal, scrolling down and back up" + `tests/e2e/disc-reveal-reliability.spec.ts` + `tests/e2e/mywork-no-overflow.spec.ts`.

8. **Disc spin never jumps backward** — the Nestwell disc's rotation angle, sampled repeatedly while playing, never regresses by more than a rounding-error amount. `tests/e2e/motion-regression.spec.ts` — "desktop: the Nestwell disc stays visible and its spin never jumps backward".

9. **Unmute is near-instant and never restarts the clip** — under 150ms from click to `muted` flipping, `currentTime` continuous across it. `tests/e2e/motion-regression.spec.ts` — "unmuting the TV is near-instant and never restarts the clip".

10. **Grid hover shows a complete ring and a zoom** — a hovered/focused tile shows a complete, unclipped inset-shadow focus ring. `tests/e2e/motion-regression.spec.ts` — "a hovered grid tile shows a complete, unclipped focus ring" (ring only). The hover-zoom half of this (`.browserImg`/`.coverImageTag`/`.coverDiscDisc` scaling to 1.05 on hover — `components/Everything/Everything.module.css`) had no test — a **GAP**, now closed.

11. **No clipped glyphs** — every `h1`/`h2` on every route, after a full scroll-through and with fonts loaded, has no heading whose own box clips its text. `tests/e2e/heading-clipping.spec.ts` (every route).

12. **No nested scrollbars** — no element anywhere on the page creates its own scrollbar except the document itself and the explicit `data-scroll-ok` allowlist (mobile card rail, player disc strip). `tests/e2e/no-nested-scrollbars.spec.ts` — "no element on the page has an unexpected scroll bar".

13. **No horizontal overflow at 768–1440** — at 768, 900, 1024, 1280 and 1440px wide, `body`/`documentElement` scrollWidth never exceeds the viewport, and all five discs stay genuinely sized (not collapsed) throughout. `tests/e2e/mywork-no-overflow.spec.ts` (all 5 widths).

14. **Dither settle animates on every visit, never snaps** — the share of resolved cells increases gradually (not 0-then-100%) on a forced play-through, a fresh visit, and a reload; settles by 4400ms after the loader's own mount. `tests/e2e/dither-settle-progression.spec.ts` (all 3 scenarios) + `tests/e2e/loader-handover-dither.spec.ts` — "the dither canvas exists and has finished settling by 4400ms". The portrait's hover/touch/keyboard interaction (72px hover circle, touch tap-toggle, keyboard focus reveal) and the reduced-motion path (dither shown directly, no settle animation, hover still works) had no test — both **GAPs**, now closed.

15. **Skills band is centred on the portrait** — the band's vertical centre sits within 4px of the portrait's own measured centre at 1440x900, 1280x720, 1920x1080 and 390x844. `tests/e2e/loader-handover-dither.spec.ts` — "band centre is within 4px of the portrait centre at ..." (all 4 sizes).

16. **No dead `href="#"` anchors** — neither the homepage nor a case-study page contains one. `tests/e2e/motion-regression.spec.ts` — "no live page contains a dead href=\"#\" anchor".

17. **No dead tiles in the Everything grid** — every tile link either opens a real, resolving case study or the reachable contact anchor, never a no-op. `tests/e2e/motion-regression.spec.ts` — "every grid tile either opens a real case study or a reachable contact link, never a no-op".

18. **Perf budgets** — no painted-frame stall during the loader (gaps under 100ms at 4x CPU, tightened from an original 300ms; under 50ms with no throttling at all — a 300ms gap is a visible stutter, not a generous allowance), the hero handover's longest main-thread task stays ≤50ms, and the first frame is solid cobalt blue under realistic throttle. `tests/e2e/perf-budget.spec.ts` (4 tests) + `tests/e2e/perf-loader.spec.ts`. **Currently failing, both the throttled and unthrottled loader frame-gap tests** — diagnosed to the handover's own setup burst in `components/Loader/Loader.tsx:255-295` (two forced layout reads + six simultaneous animation starts in one callback), not loosened to hide it — see [KNOWN_ISSUES.md](KNOWN_ISSUES.md) #3. The third perf-budget case ("a full scroll from hero to Contact") and `motion-snapshots.spec.ts`'s "snapshot: Nestwell case study" are separate, pre-existing, host-timing-sensitive flakes, confirmed to reproduce on the unmodified baseline — see KNOWN_ISSUES.md #1-2. None of these are silently counted as "green."

## GAPs found and closed

- **Reveals never stuck, under a realistic gradual scroll, generalized beyond discs** — the only existing coverage was an instant jump (motion-conflicts.spec.ts "G") and the disc-specific 60-run harness. Closed with a new test in `tests/e2e/reveal-gradual-scroll.spec.ts`.
- **Portrait hover/touch/keyboard interaction** (72px hover circle greyscale+ring, touch tap-toggle for 1.5s, keyboard focus reveals the full photo) — implemented in `motion/dither.ts` but never asserted. Closed with new tests in `tests/e2e/dither-interaction.spec.ts`.
- **Reduced-motion dither path** (no settle animation; the dither shows directly; hover still works) — implemented but never asserted. Closed with a new test in `tests/e2e/dither-interaction.spec.ts`.
- **Grid hover zoom** (the `.browserImg`/`.coverImageTag`/`.coverDiscDisc` scale-to-1.05 half of behaviour 10) — only the ring was tested. Closed by extending the existing hover-ring test in `tests/e2e/motion-regression.spec.ts`.
