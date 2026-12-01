# Known issues

Pre-existing flakes in the Playwright suite, confirmed to reproduce identically on the `motion-rebuild` baseline (commit `3cc1eb5`, before any of Part 3's Steps 7/8 work), not caused or worsened by this round's changes. Both are environment/host-timing sensitive, not behavioural bugs — the features they test are otherwise covered and passing.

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

**Symptom:** both the 4x-CPU-throttled and the unthrottled variant of the loader frame-gap test fail, consistently and reproducibly (5/5 and 5/5 runs in isolation): a ~258–269ms gap between painted frames under throttle, and a near-identical ~263–276ms gap with no throttling at all.

**Cause, diagnosed precisely via wall-clock-correlated milestones (performance.timeOrigin + performance.now(), matched against the CDP screencast's own Date.now() frame timestamps):** the gap starts ~32–41ms after `data-handover` flips to `'1'` — i.e. right at the top of `Loader.tsx`'s `after(end, …)` handover callback (`components/Loader/Loader.tsx:255-295`), not during the portrait hold where the GSAP-parse long task (also measured, ~280–360ms) actually happens — that long task is confirmed, separately, to land ~900–1400ms *earlier*, during the hold itself, and does **not** correlate with the frame gap. In one synchronous callback at handover start, the code: reads `win.getBoundingClientRect()` and `heroPhoto.getBoundingClientRect()` (two forced, FLIP-driven layout reads), starts three `anim()` calls (curtain, meta, win), then calls `heroIn()`, which queries three more elements and starts three more `anim()` calls with inline style writes in between (lines 147-176). That's two forced layouts plus six animation starts plus several style writes, all in one JS tick.

**The gap's size not changing between 4x-throttled and unthrottled runs is itself informative:** if this were dominated by JS execution time, 4x throttle should have made it roughly 4x worse. It didn't — strongly suggesting the cost is layout/style-recalc/compositor work (kicking off six simultaneous WAAPI animations across six elements, right after two forced reflows) rather than raw script execution, which throttling doesn't slow down the same way.

**Repro:**
```
npx playwright test tests/e2e/perf-budget.spec.ts -g "the loader never visibly drops a frame" --project=perf --workers=1 --repeat-each=5
```

**Why it's not addressed here:** the regression-safety request that tightened this budget (300ms → 100ms/50ms) explicitly asked to report the cause rather than loosen the number if the loader can't meet it — so the budget stays tight and this failure stays visible rather than being hidden by a looser threshold or a weakened test. An actual fix (e.g. caching the win/hero rects earlier instead of reading them inside the handover callback, or deferring `heroIn()`'s own animation-starts by a frame) is real implementation work in its own right, out of scope for this pass.
