# Known issues

Pre-existing, diagnosed gaps in the Playwright suite that aren't fixed by changing a budget or a color value — each entry below explains why, and what the real fix would involve. #1 and #2 are environment/host-timing flakes, confirmed to reproduce identically on the `motion-rebuild` baseline (commit `3cc1eb5`), not caused or worsened by any round of this rebuild. #3 and #4 are real, reproducible characteristics found during the regression-safety pass, each with one root cause fixed and verified and a second, separate, architectural cause left open and reported rather than papered over.

## 1. `motion-snapshots.spec.ts` — "snapshot: Nestwell case study" (mobile-390 and, less often, desktop-1440)

**Symptom:** `toHaveScreenshot('nestwell-case-study.png')` intermittently fails with ~0.1–0.2 of all pixels different, or times out with "Failed to take two consecutive stable screenshots."

**Cause:** `[data-parallax]` on the Nestwell case study page is a continuous scroll-scrub (`motion/reveal.ts`'s `parallax`), not a one-shot reveal — it keeps recomputing its own transform in response to scroll position for as long as the page is scrollable. Playwright's `fullPage: true` capture stitches the page together via internal scrolling, which can itself nudge the scrub between the two "stability" screenshots the assertion takes to confirm nothing is still moving. The test already masks `[data-parallax]` for exactly this reason (see the comment at `tests/e2e/motion-snapshots.spec.ts:98`), but under enough CPU contention (this suite's own parallel workers, mainly) the settle-and-compare timing can still land mid-scrub on the pixels just outside the mask.

**Repro:**
```
npx playwright test --workers=4   # full parallel run — most likely to flake
```
Passes reliably in isolation:
```
npx playwright test --project=motion-snapshots-390 -g "Nestwell case study" --workers=1
```

**Why it's not addressed here:** weakening the test (looser pixel threshold, longer settle wait) would mask real regressions in that page's visual output, which is the one thing this test exists to catch. A real fix means either freezing the parallax scrub for the duration of the capture (e.g. temporarily setting its ScrollTrigger to `scrub: false` or killing it just before the screenshot) or switching this specific snapshot to a non-`fullPage` capture per viewport slice — both are a real change to the test's own methodology, out of scope for a Steps 7/8 round.

## 2. `perf-budget.spec.ts` — "C: no frame over 50ms at 4x CPU throttle › a full scroll from hero to Contact"

**Symptom:** the longest main-thread task measured during a synthetic 120-step scroll (4x CPU throttled) occasionally exceeds the 50ms budget — observed 54–219ms across different runs on this host, most often in the 50–110ms range.

**Cause:** not yet root-caused to a specific call site. Verified via `git stash` + re-running on the unmodified baseline commit (`3cc1eb5`) that this already failed there too, at a similar magnitude (75ms observed on one baseline run), so it predates Steps 7/8 and isn't something this round's `scrubGhostReveal` (Step 8) or any other new ScrollTrigger introduced — confirmed separately by re-running with Step 8's ghost-scrub wiring disabled, which made no difference to the measured longest task. The likely explanation is cumulative cost across the page's several already-existing scrub-driven `ScrollTrigger`s (the theme crossfade per section, parallax, disc float) under a rapid synthetic scroll (a `window.scrollTo` every ~16ms) at 4x throttle — a real user's scroll is rarely this fast or this synthetic-event-dense, so this may be partly a property of the test's own scroll-simulation method rather than of real-world scrolling, but that hasn't been confirmed either way.

**Repro:**
```
npx playwright test --project=perf -g "full scroll from hero to Contact" --workers=1
```
Flakes even in isolation (not just under parallel contention) — re-run a few times if it passes once.

**Why it's not addressed here:** finding the actual source (profiling under throttle, bisecting across the existing ScrollTrigger instances) is real investigative work in its own right, separate from Steps 7/8's loader and My-work scope. Flagged here rather than silently left unmentioned, and rather than "fixed" by loosening the budget, which would hide a real (if pre-existing) perf characteristic.

## 3. `perf-budget.spec.ts` — "the loader never visibly drops a frame by more than 100ms" (and its unthrottled 50ms counterpart)

**Symptom:** both the 4x-CPU-throttled and the unthrottled variant of the loader frame-gap test fail, consistently and reproducibly, with a ~220-285ms gap between painted frames. The magnitude is essentially the same whether throttled or not, and — this is the key finding below — the *location* of the single worst gap moves between runs: sometimes during the early frame-cycling (frame[0]→frame[2]), sometimes between `data-motion-go` and `data-handover`, sometimes right after the last frame before the handover.

**Fixed:** the handover's own `after(end, …)` callback (`components/Loader/Loader.tsx`'s `scheduleHandover`) used to read `win.getBoundingClientRect()` and `heroPhoto.getBoundingClientRect()` (two forced, FLIP-driven layout reads) and then start six WAAPI animations (curtain, win, meta, kicker, intro, cue) and several inline style writes, all in one synchronous tick right at handover start. Both rects are now measured once during the last frame's own quiet hold (`measureHandoverRects()`, scheduled 150ms before the handover, re-measured only on resize) and cached; the handover tick reads zero DOM rects and splits its six animation-starts across two rAF-aligned frames. Confirmed via `loader-sequence.spec.ts` and `loader-handover-dither.spec.ts`, both fully green, that the visible timing is unchanged, and via a full rebuild (`next build`) before every measurement below — a first pass at this diagnosis was run against a stale `out/` and discarded.

**Why this fix alone doesn't make the test pass:** rebuilding and re-measuring 5 fresh runs still show the same ~220-280ms gap, now at several *different* points across the sequence from run to run (frame[0]→frame[2], frame[4]→handover, motion-go→handover), never reliably at the one moment this fix targeted. Two things point at the already-documented GSAP dynamic-import parse (this test's own name: "even though the GSAP parse blocks the main thread") rather than anything specific to the handover: the gap's size doesn't change between throttled and unthrottled runs (a pure-JS cost would scale ~4x under throttle), and its *location* varies with wherever that import's network fetch happens to actually finish parsing, which collides with whatever frame-transition or animation-start is in flight at that instant. The test's own original comment already treats this long task as an accepted, inherent cost of the loader's architecture (compositor-only animations were meant to absorb it without a visible drop) — the budget tightened in this pass may be asking for a guarantee the current architecture (a synchronous dynamic import racing a fixed animation schedule) cannot give regardless of which single callback gets optimized.

**Repro:**
```
npx next build && npx playwright test tests/e2e/perf-budget.spec.ts -g "the loader never visibly drops a frame" --project=perf --workers=1 --repeat-each=5
```

**Why it's not addressed further here:** the regression-safety request that set this budget (100ms/50ms) explicitly asked to report the cause rather than loosen the number if the loader can't meet it — so the budget stays tight and this failure stays visible. The handover-specific cause named in the request is fixed and verified; what remains is a question of whether to change the GSAP-import scheduling itself (e.g. importing earlier and absorbing the parse cost before any frame animation starts, or explicitly yielding between the import and the next scheduled frame) — a decision about the loader's architecture, not a bug in one callback, and out of scope for this pass.

## 4. `smoke.spec.ts` — "home page loads with the right fonts and no accessibility violations"

**Symptom:** fixed the test's own race (it used to scan 1500ms after navigation, well before the loader's own ~1900ms-to-handover schedule even starts — so it was usually scanning the loader's curtain+meta text, whose contrast axe correctly flagged). Now waiting for `data-loader === 'done'` and `document.fonts.ready` before scanning, that specific violation is gone — but the scan now reliably reaches a *different* state it never reliably reached before, and axe flags several more color-contrast violations there: `.tileKind`, `.note`, and project-subtitle text inside the Case studies grid (`components/Everything/Everything.tsx`), reported against a white background.

**Cause, and why it's not a simple color fix:** `.everything`'s own CSS sets a real dark background (`background: var(--ink)`) specifically so this content isn't contrast-broken before a visitor scrolls there (see the comment on that rule) — but `ScrollTheme.tsx`'s cross-fade system clears every section's own CSS background to `transparent` once it sets up each section's scroll-linked `ScrollTrigger` (`startCrossfade()`, around line 295), relying entirely on `document.body`'s own background — which each section's trigger only tweens once scrolled near it. At scroll 0, body is still the hero's white, so any section below the fold that GSAP has already wired up (which, now that this test correctly waits for the loader, it reliably has) sits on a transparent/white background with no local fallback, even though a real visitor never sees it that way — they only reach that section by scrolling, which is also what drives the cross-fade. A first attempt in this pass "fixed" the flagged colors by darkening them — reverted, because that breaks real-world contrast against the section's actual (dark) background instead (verified: `.note`'s original `#8e8e8e` reads ~5.95:1 against `--ink` — fully compliant — and ~3.82:1 after darkening, which is worse).

**Repro:**
```
npx next build && npx playwright test tests/e2e/smoke.spec.ts -g "no accessibility violations" --project=desktop-1440 --workers=1
```

**Why it's not addressed further here:** the actual fix is either architectural (give each section a real fallback background until its own cross-fade trigger has fired, rather than clearing to transparent unconditionally) or in the test (scan contrast at each section's own scroll position, not once from the top) — both are real design decisions, not a color value to tweak, and out of scope for a "wait for the loader" fix. The loader-timing race this was supposed to fix is fixed and verified; this is a new, deeper finding the same fix happened to uncover.
