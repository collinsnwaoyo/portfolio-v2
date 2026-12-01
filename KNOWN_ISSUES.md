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
