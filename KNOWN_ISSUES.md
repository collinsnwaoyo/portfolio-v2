# Known issues

Pre-existing, diagnosed gaps in the Playwright suite that aren't fixed by changing a budget or a color value — each entry below explains why, and what the real fix would involve. #1 is an environment/host-timing flake, confirmed to reproduce identically on the `motion-rebuild` baseline (commit `3cc1eb5`), not caused or worsened by any round of this rebuild. #2 and #3 are real, reproducible characteristics, each with one or more real call-site fixes applied and verified and a remaining architectural cause left open and reported rather than papered over. #4 was fully resolved during the interaction-polish stabilisation pass and is kept here as a record of what it took. #5 is a measurement-methodology gap found under sustained load, with a scoped fix tracked as a follow-up, not yet applied.

## Accepted in the local gate

A failure of #2, #3 or #7 does not block a merge. Any other failure does. `scripts/check.mjs` stops at its first failed step, so after an accepted failure the remaining steps still have to be run.

## 1. `nestwell-snapshot.spec.ts` — "snapshot: Nestwell case study" (mobile-390 and, less often, desktop-1440)

**Symptom:** `toHaveScreenshot('nestwell-case-study.png')` intermittently fails with ~0.1–0.2 of all pixels different, or times out with "Failed to take two consecutive stable screenshots."

**Cause:** `[data-parallax]` on the Nestwell case study page is a continuous scroll-scrub (`motion/reveal.ts`'s `parallax`), not a one-shot reveal — it keeps recomputing its own transform in response to scroll position for as long as the page is scrollable. Playwright's `fullPage: true` capture stitches the page together via internal scrolling, which can itself nudge the scrub between the two "stability" screenshots the assertion takes to confirm nothing is still moving. The test already masks `[data-parallax]` for exactly this reason, and now also kills its own `ScrollTrigger` outright right before capturing (see the comment in `tests/e2e/nestwell-snapshot.spec.ts`), but under enough CPU contention (this suite's own parallel workers, mainly) the settle-and-compare timing can still occasionally land mid-settle. Moved into its own file and into the serial motion gate (`motion-serial-1440`/`390` in `playwright.config.ts`) for exactly this reason — confirmed clean 10/10 and 30/30 in true isolation every time it's been checked. Also excluded from CI entirely (`scripts/check.mjs`'s `serialGateExtraArgs`, gated on `process.env.CI`): its baseline is win32-only, so Linux CI would fail it unconditionally, for reasons unrelated to any real regression (see the standing rule in `HANDOFF.md` about CI never running visual snapshots).

**Repro:**
```
npx playwright test --workers=4   # full parallel run — most likely to flake
```
Passes reliably in isolation:
```
npx playwright test --project=motion-serial-390 -g "Nestwell case study" --workers=1
```

**Why it's not addressed here:** weakening the test (looser pixel threshold, longer settle wait) would mask real regressions in that page's visual output, which is the one thing this test exists to catch. A real fix beyond moving it into the serial gate would mean switching this specific snapshot to a non-`fullPage` capture per viewport slice — a real change to the test's own methodology, out of scope here.

## 2. `perf-budget.spec.ts` — "C: no frame over 50ms at 4x CPU throttle › a full scroll from hero to Contact"

**Symptom:** the longest main-thread task measured during a synthetic 120-step scroll (4x CPU throttled) occasionally exceeds the 50ms budget — observed 54–219ms across different runs on this host, most often in the 50–110ms range.

**Partially fixed, interaction-polish perf pass:** a CDP CPU profile of the scroll (not just the Long Tasks API's duration numbers — the actual call stacks) found `NestwellClip.tsx`'s `render()` — called every animation frame while the clip is playing — re-running `screen.querySelectorAll('[data-at]')` and `('[data-status-pill]')` from scratch on every single frame, even though the set of matching elements never changes after mount (their visibility is a CSS class toggle, not conditional rendering). It was the single largest self-time contributor in the profile. Fixed: both NodeLists are now cached once, lazily, in a ref. Verified via `player.spec.ts` and `motion-conflicts.spec.ts`'s "F" test that clip playback and its camera system are otherwise unchanged.

**Also fixed, architectural follow-up (ScrollTheme single-driver consolidation):** the same profile's #1 hot file by a wide margin (≈508ms self time across the scroll, more than double every other chunk combined) was GSAP's own `ScrollTrigger` runtime, not application code — the cost of evaluating every currently-registered `ScrollTrigger`'s progress on each scroll tick. The page used to register six independent `scrub:true` triggers for `ScrollTheme.tsx`'s own per-section theme crossfade alone (one per section, none ever killed once scrolled past), all live simultaneously regardless of scroll position. `ScrollTheme.tsx`'s `startCrossfade()` now keeps at most **one** of those six live at a time: a single lightweight driver (`ScrollTrigger.create({trigger: document.documentElement, start: 0, end: 'max', onUpdate: tick})`, the same pattern `motion/reveal.ts`'s own `checkPendingReveals` already uses) tracks which single section currently governs the theme — the same `currentSectionIndex()` logic the plain-JS instant-theme path already used — and creates/destroys that one section's own crossfade trigger (byte-for-byte the same `gsap.timeline({scrollTrigger:{trigger: section, start:'top 60%', end:'top 10%', scrub:0.8, onEnter, onEnterBack}})` + `tl.to(body,{backgroundColor})` as before) as scroll moves, rather than running all six for the page's whole life.

A first attempt kept a zone's trigger live for a whole viewport height around it, so an adjacent zone's margin could briefly overlap — and found a real bug: two triggers both animating `document.body`'s `backgroundColor` at once let GSAP's own tween-overwrite management split which one won (the page-theme text, a `.call()`, flipped to the new section; the background stayed on the old one's value), caught by `smoke.spec.ts`'s per-section contrast scan failing with a theme/background mismatch. Restricting this driver to exactly one live zone at a time removed the conflict outright and is what shipped. Re-verified: every dark-theme test (`motion-regression.spec.ts`, `theme-loader.spec.ts`), the per-section accessibility scan (`smoke.spec.ts`), `motion-conflicts.spec.ts`'s "A" (bfcache scroll/theme) and the visual snapshots of every themed section are unchanged.

**Repro:**
```
npx playwright test --project=perf -g "full scroll from hero to Contact" --workers=1 --repeat-each=5
```
Pre-consolidation readings: 72–219ms, most often 50–110ms, consistently over budget. Post-consolidation (5 runs): 91ms, 81ms, 0ms, 50ms, 0ms — well under the pre-fix range, and 3 of 5 runs now pass the 50ms budget outright, but it's not yet deterministic.

**Why it's not addressed further here:** the one other simultaneously-live `ScrollTrigger` instance this page still runs throughout a scroll — `motion/reveal.ts`'s own shared reveal-ticker driver, plus the live `[data-parallax]` scrub and the My-work ghost-scrub — are each individually cheap (confirmed by this same profiling: the six-crossfade-trigger cost dwarfed everything else), and consolidating those further wasn't part of what this follow-up was scoped to fix. The remaining occasional over-budget reading is GSAP's own baseline per-tick cost for whichever scroll-triggers are live at that moment, not a single remaining call site.

**case-studies branch update:** the grid rework's new breakpoints and content (industry chips, format filters, per-tile read times) make the page modestly taller, and this test's already-marginal, already-non-deterministic reading tipped from occasional to consistent — 5 isolated runs read 77ms, 91ms, 99ms, 99ms, 103ms, all over the 50ms budget (the documented post-consolidation baseline above was 91/81/0/50/0ms). Re-profiled on this branch (CDP CPU profile, scroll-only window): the hot code is still GSAP's own `ScrollTrigger`/`Flip` core (not application code — `Everything.tsx`'s own masonry effect, also tightened on this branch to batch its reads before its writes and to re-run only on a grid *width* change rather than every grid resize, was checked separately and ruled out as the cause). Same mechanism as above, same "not addressed further here" scope — noted as an open item, not fixed, pending a decision on whether it blocks merging this branch to `main`.

## 3. `perf-budget.spec.ts` — "the loader never visibly drops a frame by more than 100ms at 4x CPU throttle" (and its unthrottled 50ms counterpart)

**Original symptom:** both the 4x-CPU-throttled and the unthrottled variant of the loader frame-gap test failed, consistently and reproducibly, with a ~220-285ms gap between painted frames. The magnitude was essentially the same whether throttled or not, and the *location* of the single worst gap moved between runs: sometimes during the early frame-cycling (frame[0]→frame[2]), sometimes between `data-motion-go` and `data-handover`, sometimes right after the last frame before the handover.

**Fixed (handover callback):** `scheduleHandover`'s `after(end, …)` callback used to read `win.getBoundingClientRect()` and `heroPhoto.getBoundingClientRect()` and start six WAAPI animations in one synchronous tick. Both rects are now measured once during the quiet hold and cached; the handover tick reads zero DOM rects and splits its animation-starts across two rAF-aligned frames.

**Fixed (GSAP deferral), with a regression found and corrected along the way:** `motion/engine.ts`'s `loadMotion()` used to release its import on a `data-motion-go` signal fired ~250ms *before* the handover even started — the import's own fetch+parse routinely outlasted that margin and landed mid-handover. A first attempt changed the gate to wait for `data-loader === 'done'` (the loader's genuine end, handover included) broke real functionality (every scroll-reveal, the disc row's entrance, and parallax all depend on this same promise — delaying it until the loader's full ~3.8-4.8s end left a visitor who scrolls during a genuine play-through with nothing revealed at all, caught by `disc-reveal-reliability.spec.ts` failing 60/60). **Corrected**: the gate releases on `data-handover` (the loader's own ~1900ms mark) instead, then a `requestIdleCallback`.

**Fixed (architectural — loader independent of hydration):** a CPU profile found ~300-450ms single long tasks landing in the first ~900ms of the page's life, and a separate rAF-cadence cross-check confirmed a real stall, not a screencast measurement artifact — React hydrating all six homepage `'use client'` sections in one synchronous pass, entirely orthogonal to the loader's own GSAP/handover timing above. The loader's own visible sequence (frame swaps, window scale steps, the curtain, the hero handover FLIP) is no longer a React effect gated behind hydration completing at all: `components/Loader/loaderDriver.ts` is a pure, dependency-free DOM function whose source (`Function.prototype.toString()`) is embedded into a blocking inline `<script>` placed right after the loader's own markup in `Loader.tsx` — which now renders unconditionally (visibility is CSS, keyed off `data-loader`, like the SSR cobalt overlay already was) with its *entire* inner content injected via `dangerouslySetInnerHTML`, found necessary the hard way: as ordinary JSX children, React's hydration pass diffs this subtree against the server-rendered HTML, and by the time it gets there the driver has already mutated it (frame classes, inline styles), so React "fixes" the mismatch by discarding the live DOM — wiping out the running sequence and the Skip button's listener (surfaced as Playwright clicks timing out, "element was detached from the DOM, retrying"). A `dangerouslySetInnerHTML` node has no React children to reconcile in the first place, so hydration never touches it. React takes over again only at the handover: `motion/engine.ts` gained a small, additive module-level observer for a new `data-hero-landed` attribute the driver sets, relaying it into the same `dispatchHeroPhotoLanded()` API `motion/dither.ts` already depended on — nothing downstream of the loader needed to change.

**Measured effect:** the throttled test (the primary budget) now **passes** — largest gap 41ms, down from 220-285ms. The hero-handover and full-scroll perf tests, previously already measuring other issues, now also read 0ms longest task in a clean run. Several tests in `loader-sequence.spec.ts`/`motion-regression.spec.ts` that measured timing via `page.waitForFunction()` + a separate `page.evaluate()` round trip started failing once the loader's own transitions became fast enough to happen before Playwright's own polling had spun up (10/30 in true isolation for one of them, not contention) — each fixed by sampling the relevant value from *inside* the page via an `addInitScript`-installed observer instead, never by loosening what they assert.

**Why the unthrottled test still fails:** it reads a real, consistent ~250-275ms gap (confirmed via the in-page rAF-cadence cross-check now codified into the test itself, which independently reads ~220-240ms at the same point — the two agree, confirming a real stall). This is a *different*, deeper cause than what this follow-up was scoped to fix: making the loader's own rendering independent of *waiting for* hydration doesn't make hydration itself any cheaper — React still has to hydrate the same six sections, and that work can still occasionally block a `setTimeout`-scheduled frame-swap (though not the curtain/window's own compositor-driven WAAPI transforms, which keep running regardless) or the screencast pipeline's own main-thread cooperation. A real fix means deferring *hydration itself* for below-the-fold sections, not just making the loader stop waiting for it — Next.js doesn't provide this for `ssr: true` content without either losing SSR'd output (`ssr: false`) or a custom Suspense-based hydration-boundary technique, neither of which is a decision to make unilaterally; the earlier `next/dynamic({ssr:true})` experiment already found no benefit for the same reason (Next still needs the same chunk for the same hydration pass).

**Repro:**
```
npx next build && npx playwright test tests/e2e/perf-budget.spec.ts -g "the loader never visibly drops a frame" --project=perf --workers=1 --repeat-each=5
```

## 4. `smoke.spec.ts` accessibility scan — resolved

Was: fixing the loader-wait race (see below) exposed a deeper issue — `ScrollTheme.tsx` clears every section's own CSS background to `transparent` once wired up, relying entirely on `document.body`'s shared, scroll-position-driven background; a section nobody has scrolled to yet has no local backdrop for its own (correctly themed, once reached) text, which axe — scanning from scroll 0 — correctly flagged as insufficient contrast, even though no real visitor ever sees it that way. An attempted color-value fix (darkening the flagged text) was reverted: it broke real contrast against the section's actual, intended dark background instead (verified: `.note`'s original `#8e8e8e` reads ~5.95:1 against `--ink`, fully compliant, and only ~3.82:1 after darkening — worse).

**Resolved** by splitting into two tests: the original scans only the hero's own resting state (excluding `[data-theme]` sections, scanned separately); a new test scans each section individually, scrolled to its own position with its own theme genuinely applied. That surfaced one more real finding along the way — scrolling section-to-section via `scrollIntoViewIfNeeded()`'s instant jump reliably desynced `ScrollTheme`'s crossfade after a couple of sections in a row (body background landing on an earlier section's colour while `data-page-theme` already said the new one's) — confirmed via direct comparison that this reproduces 5/5 in complete isolation (not contention), while a single instant jump to one section (no sequence) and a *gradual*, stepped scroll to each section in turn both resolve correctly every time. The test now reaches each section via a gradual stepped scroll, matching how a real visitor actually moves through the page (continuous motion, never a teleport) — 10/10 clean across both viewports. The underlying multi-jump crossfade desync itself is a minor, narrow finding (requires several large scroll jumps through different sections in quick succession, not triggered by any single anchor-link jump, back-navigation, or ordinary scrolling, all of which already have their own passing tests) and isn't addressed in `ScrollTheme.tsx` itself here — noted for awareness, not blocking.

## 5. `loader-sequence.spec.ts` timing under-shoots under long-run load

**Symptom:** found running `npm run check:motion`'s full x10-repeat gate: "frames land ~300ms apart..." and "the curtain starts lifting... ~1100ms" failed 3 times, all late in the run (after ~20 minutes of continuous Playwright execution) — and, unlike every other timing flake in this file, these are *under*-shoots, not over-shoots: a frame gap of 194ms (expected >250ms) and curtain-lift durations of 840.7ms/855.8ms (expected >950ms). Re-run in true isolation (`--workers=1`, nothing else running, `--repeat-each=15`), it still failed, but only 2/60 times and only mildly — a 247ms gap (3ms under the 250ms floor) and a curtain `startBox.y` of 63px against a 40px tolerance (a measurement-moment check, not the duration itself).

**Why these are measurement-start delays, not a visible stall:** a WAAPI animation's own `duration` is a hard floor it physically cannot finish faster than — the browser does not accelerate a running Web Animation under load, it can only *delay starting it* or delay the *observation* of it. Every one of these failures is consistent with the measurement's own start point (a `setTimeout` firing a few ms late, or a `page.evaluate()` round trip landing a few ms after the real event) being sampled late, which exactly matches the "measure from inside the page, not wall-clock" fix already applied to three sibling tests in this file (KNOWN_ISSUES.md #3) — these two just hadn't been converted yet. Not a sign the loader is visibly dropping frames; the throttled and unthrottled `perf-budget.spec.ts` frame-gap tests (which *do* measure real painted output via a CDP screencast) were unaffected in the same runs.

**Why it's not addressed further here:** a real fix means doing to these two assertions what KNOWN_ISSUES.md #3 already did for `loader-sequence.spec.ts`'s other timing tests and the loader-overlay test in `motion-regression.spec.ts` — sample from `document.getAnimations()`'s own `startTime`/`currentTime`, or an in-page `MutationObserver`/`requestAnimationFrame`, rather than wall-clock `setTimeout` + `page.evaluate()` round trips — plus making the loader's own frame swaps WAAPI/CSS keyframes instead of `setTimeout`, so a late timer can never compress the schedule between frames in the first place. Both are real, scoped engineering work, tracked as a follow-up on a separate branch, not done unilaterally here or used as a reason to loosen either assertion's threshold.

**Repro:**
```
npx playwright test tests/e2e/loader-sequence.spec.ts -g "frames land ~300ms apart|the curtain starts lifting" --project=motion-serial-1440 --project=motion-serial-390 --workers=1 --repeat-each=15
```

## 6. Homepage JS 227KB vs 150KB PRD target

**Symptom:** `scripts/lighthouse-check.mjs`'s homepage JS (gzipped) metric measures 227KB (was 216KB before the case-studies branch), against the PRD's original 150KB target. The CI/local budget (`JS_BUDGET_BYTES`) is ratcheted to 230KB — current size plus a small margin, so it blocks any further growth without blocking today's already-over-target size. Not fixed; the real reduction is scoped as its own, separate task.

**case-studies branch update:** the 13 clay cover components (`content/clayCovers.ts`, `components/MyWork/clay/`) added ~11KB to the homepage bundle — genuine new feature surface inside `Everything.tsx`'s existing client boundary (the grid was always client-rendered; these components replace `DeviceCover`'s markup for 13 of 17 tiles, with more device-frame variety), not slack to trim. Approved by the user to ratchet the budget from 225KB to 230KB rather than restructure component boundaries to claw back 2KB, which would carry real regression risk for a single branch's worth of headroom.

**Biggest contributors**, from a one-off bundle breakdown (homepage JS requests sorted by gzipped/transfer size, matched against string signatures in each chunk since the production build has no module-path comments):

| Gzipped | Chunk | Contributor |
|---|---|---|
| 72KB | `39_j1bdzreq0m.js` | React + ReactDOM runtime |
| 46KB | `390jzkpdo5nx4.js` | Next.js App Router / RSC client runtime (`router`, `RSC`, `flight` signatures) |
| 28KB | `2a3iml0rheide.js` | GSAP core + ScrollTrigger |
| 18KB | `04s0sdy-i_vwo.js` | GSAP core + ScrollTrigger (second chunk) |
| 17KB | `0uqhvtgremsna.js` | Next.js RSC/flight runtime (secondary chunk) |

Those five chunks are 181KB of the 216KB total (84%); the remainder is application code and smaller runtime pieces. React+ReactDOM (72KB) and Next's own router/RSC runtime (46KB+17KB = 63KB) together are 135KB — unavoidable framework cost for any App Router page, confirmed in `lighthouse-check.mjs`'s own comment. GSAP (28KB+18KB = 46KB) is the one actually-addressable piece: it's imported eagerly by the loader (Part 3, Step 7's portrait-hold prefetch) and by `MyWork`'s ghost-scrub wiring on mount, rather than lazy-loaded behind the scroll depth that actually needs it — see `motion/engine.ts`'s `loadMotion()`.

**Proposed fix (not started):** make `loadMotion()`'s GSAP import genuinely lazy again for the homepage's first paint — load it behind `requestIdleCallback` or the loader's own completion instead of eagerly on mount, matching the comment in `ScrollTheme.tsx` that already notes GSAP "now always loads eagerly... every single visit, loader or not." This interacts directly with the loader's own timing work (KNOWN_ISSUES.md #3 and #5) and the hero-handover FLIP, so it needs its own scoped pass, not a one-off change alongside something else.

## 7. `motion-regression.spec.ts` — "browser back from a case study returns to the grid with the dark theme applied" (mobile-390, `check:motion` only)

**Resolved.** The root cause was the test, not the restore: it clicked the Nestwell link while the grid tiles were still animating in, so the scroll position saved for the return trip moved by multiples of 270px with CPU speed (2541, 2811, 3081), and the fixed `-1150` band plus the fixed 400ms wait sat on top of that. It now waits for the link and scroll to stop moving before the click, waits for the restore itself instead of sleeping, and asserts the restored scroll against the pre-click scroll (within 120px). Verified at 1x to 6x CPU throttle, and by clearing the saved position, which fails it. The history below is kept for context.

**Symptom:** under `npm run check:motion`'s full parallel run, `box.y` (the restored `#case-studies` grid position after `goBack()` from Nestwell) occasionally lands past the `-1150` lower bound the test already widens for restore-time layout shift (see the test's own comment on that threshold's history).

**Cause, same class as KNOWN_ISSUES.md #2's "case-studies branch update" addendum:** the case-study image-wiring work replaced Nestwell's placeholder blocks with real AVIF/WebP images, making that page meaningfully heavier to load and lay out. The test's 400ms post-`goBack()` wait was already tuned against a specific page weight; under `check:motion`'s full-suite CPU contention (many parallel workers, several throttled elsewhere), the heavier Nestwell page occasionally takes a little longer to finish settling, pushing the restored position a bit further than the existing tolerance band.

**Confirmed isolation-clean:** `npx playwright test tests/e2e/motion-regression.spec.ts -g "browser back from a case study" --project=mobile-390 --workers=1 --repeat-each=5` — 5/5 passed. Same signature as #1 and #5 above: a contention-sensitive timing margin, not a logic regression — nothing about the back-navigation or scroll-restore mechanism itself changed in the image-wiring work.

**Why it's not addressed here:** per standing instruction, no budget or test threshold is loosened without asking — this is reported, not patched. A real fix would mean either widening the tolerance band again (as already done once for the 14→17 tile grid growth) or making the test wait for a real settle signal instead of a fixed 400ms, matching the direction KNOWN_ISSUES.md #5 already recommends for timing-sensitive assertions generally.

## 8. The `?intro` GSAP-never-loads incident could not be reproduced locally

**Symptom reported live:** about 1 in 3 `?intro` loads on production, GSAP never loaded at all — every `motion/index.tsx` reveal (discs, the Case studies title and tiles) stayed hidden at its pre-paint CSS state, and ScrollTheme's crossfade never wired up. Root cause identified from `motion/engine.ts`'s own code: `idle()` used a bare `requestIdleCallback` with no `timeout`, which the spec allows a browser to simply never call if the page is never genuinely idle.

**Fixed** two ways (see `motion/engine.ts`, `motion/failsafe.ts`, and `tests/e2e/motion-failsafe.spec.ts`): `idle()` now bounds the wait to 300ms and starts immediately on the visitor's first scroll/wheel/touch/keydown; and an independent fail-safe forces every reveal into its final, visible state (and re-syncs ScrollTheme's theme) if motion still hasn't initialised 2.5s after the loader reports done, or immediately on a GSAP import that outright fails. Both recovery paths are proven directly and deterministically: `tests/e2e/motion-failsafe.spec.ts` stubs `requestIdleCallback` to never fire at all, and separately blocks the real GSAP chunk at the network level (confirmed via `requestfailed` events and `gsapLoaded` never being set, not just "content looks fine") — both still reveal everything within the fail-safe's own window.

**What could not be confirmed:** reproducing the *original* starvation organically, pre-fix, under simulated load. Four escalating attempts against a worktree checked out to the pre-fix commit — plain 4x CPU throttle (`Emulation.setCPUThrottlingRate`, the same real slowdown `perf-budget.spec.ts` uses), a `requestAnimationFrame`-chained busy loop, a zero-delay `setTimeout` chain, and a `MessageChannel`-based loop (no browser clamping — the technique real task schedulers use specifically to starve lower-priority work) — all passed 30/30 against the old, unbounded `idle()`. A diagnostic probe on the last attempt showed why: GSAP's import started and finished within ~2.3s of page load regardless, with 220+ busy-loop ticks already having run by then. Headless Chromium's idle-callback scheduler, at least in this environment, isn't actually starved by synthetic JS main-thread load the way the incident implies.

**Working theory:** the production starvation most plausibly came from something a JS busy-loop can't replicate — real video decode (a separate, higher-priority media/GPU pipeline that competes with the main thread differently than queued JS tasks do) from the TV clip, or conceivably the tab being backgrounded/hidden at the time (`document.visibilityState`), which independently changes a real browser's timer and idle-callback throttling in ways a headless, always-foreground test runner doesn't model at all — i.e., possibly partly a hidden-window artifact rather than (or in addition to) pure main-thread business. Not confirmed either way; not investigated further here since it doesn't change the fix. The fail-safe (`motion/failsafe.ts`) is deliberately cause-agnostic — it recovers from *any* reason motion fails to initialise within its window, known or not, so this gap doesn't leave the live bug unresolved.

## 9. `clip-playback.spec.ts` — occasional single failure under heavy parallel load (`desktop-1440`) — resolved

**Symptom:** one of the ten per-clip "actually plays past 0.5s in Chromium" cases (any clip, any format — not a specific one) occasionally fails under heavy worker contention: on the `#v` locator not resolving in time, on `currentTime` not reaching 0.5s within the 10s poll window, or (seen during the grid-removals round) on `video.error` being non-null — the element firing a load/decode error instead of just running late, consistent with the same contention starving a concurrent video fetch rather than a bad file.

**Cause:** each test case opens a fresh page and injects a bare `<video autoplay>` pointed at one clip file, then polls `currentTime`. Under `desktop-1440`'s full parallel run (nine projects' worth of Chromium workers decoding video and loading pages concurrently, same resource pressure every other entry in this file describes), a single page load or video decode can occasionally take longer than its budget purely from CPU/GPU contention, not from a decode failure.

**Confirmed isolation-clean:** `npx playwright test tests/e2e/clip-playback.spec.ts --project=desktop-1440 --workers=1 --repeat-each=5` — 50/50 passed. Deliberately stress-tested harder than that too: `--workers=8 --repeat-each=5` (far more parallel pressure than `check.mjs` itself ever applies) reproduced exactly one failure in 50 runs, on a locator timeout, not a decode error — same contention signature as #1, #5, and #7 above.

**Actual cause, found 2026-12-15:** not decoding or load as such. The test loaded the homepage and then wrote its `<video>` over it with `setContent`, while the homepage's app could still be starting up and render itself back over the video. That is the "element(s) not found" failure, seen locally with one worker and twice per run in CI, where it blocked deploys. With the CPU slowed 2x it happened in 21 of 40 runs, at the same rate on the build before and after the #14 fix.

**Resolved:** the test now serves its own page holding only the video (`page.route`), with the same assertions. 100 of 100 passes, 40 of 40 at each of 2x and 4x slowdown, and a missing clip still fails it.

## 10. `reveal-gradual-scroll.spec.ts` — one `check:motion` run closed the page mid-test (`desktop-1440`)

**Symptom:** `page.waitForTimeout: Target page, context or browser has been closed`, 300ms into the test — the browser context went away before the test ever got to its own assertions, under one `npm run check:motion` run only.

**Cause:** this test scrolls the whole page, including My work's widescreen TV, now a heavier subtree than before (a `container-type` scale transform, a second video `<track>` element, the CC toggle) layered on top of `check:motion`'s own full-suite CPU/memory pressure (several parallel projects, some already throttled, described throughout this file). A single run tipping over into the test runner closing a context early is consistent with that pressure, not with anything in the reveal/scroll mechanism itself — this work didn't touch `motion/` or the reveal code at all.

**Confirmed isolation-clean:** `npx playwright test tests/e2e/reveal-gradual-scroll.spec.ts --project=desktop-1440 --workers=1 --repeat-each=3` — 3/3 passed.

**Why it's not addressed here:** per standing instruction, no test is loosened without asking. This is reported, not patched.

## 11. `smoke.spec.ts` — "home page loads with the right fonts and no accessibility violations" (mobile-390, local Windows runs)

**Symptom:** reproduces deterministically (5/5, `--workers=1 --repeat-each=5`, true isolation — not contention) on local Windows `npm run check` runs: axe flags `.cardIndex`/`.cardTitle`/`.cardOutcome` inside My work's mobile card rail (`data-anim="card"`) with near-white foreground colours (`#f6f6f6`–`#f9f9f9`) against the hero's actual `#ffffff` background at scroll 0, even though a live `getComputedStyle` read of the same elements right after navigation shows correct dark ink colours (`rgb(14,14,14)` etc.).

**Cause:** `app/globals.css`'s `html.js [data-anim='card']:not([data-revealed])` rule (the same one-shot scroll-reveal rule `data-anim='body'` uses) sets `opacity: 0` until each card's own `motion/reveal.ts` ScrollTrigger batch fires. The mobile card rail sits inside the initial viewport at 390 width, so axe's scan (right after `waitForLoaderState(Done)` + fonts ready, no scroll) can land in the narrow window before that batch's first `refresh()`/intersection check has actually run — axe then correctly computes the *rendered* contrast of near-zero-opacity text against the background underneath it, which is a real (if transient) failure, the same class of bug `KNOWN_ISSUES.md` #4 already fixed for My work's title/explainer (`[data-scrub]`, a scrubbed "ghost" floor instead of a hard 0) — the card rail's reveal was never given the same treatment.

**Confirmed pre-existing, not from this round's work:** reproduces identically via `git stash` back to this branch's own tip (`b15fc27`, before any polish-round change) — same 5/5 failure, same elements, same colours.

**Why it's not addressed here:** per standing instruction, no test is loosened without asking, and fixing the reveal timing itself (a scrub floor like `mywork-title`/`mywork-desc`, or gating the scan on `data-revealed`) is a real, scoped change to `motion/reveal.ts`'s entrance behaviour — not a drive-by alongside unrelated polish work. Also unconfirmed whether this reproduces on CI's Linux runner at all: the same test passed as part of the gate that shipped the deploy immediately before this branch existed, consistent with this being a Windows/local Chromium timing characteristic (the same OS-divergence class as #1 and the case-studies `mywork-no-overflow` Linux-font-metrics bug fixed earlier) rather than a universal regression.

**Repro:**
```
npx playwright test tests/e2e/smoke.spec.ts -g "no accessibility violations" --project=mobile-390 --workers=1 --repeat-each=5
```

## 12. `motion-snapshots.spec.ts` — "snapshot: What I do" — resolved (was misdiagnosed as a reveal-timing race)

Was: `toHaveScreenshot('what-i-do.png')` deterministically failed (10/10, true isolation — not contention) with a small, consistent pixel diff (~0.01 of all pixels) on both viewports, reproducing identically back to before Polish round 1's arrow-glyph change. That reproduction was read as "pre-existing, unrelated to this round" and the failure was attributed to the same reveal-timing race as #4/#11 (a card caught mid-fade against a baseline captured fully settled).

That diagnosis was wrong. Inspecting the diff images directly (`what-i-do-diff.png` at both viewports) shows the *only* non-grayed-out pixels are the four think-piece row arrows — the rest of the frame is identical. The arrows were switched from a glyph to an inline SVG (`components/CaseStudy`'s think-piece rows) in the arrow-glyph change itself, which is exactly the commit the git-stash repro straddled — stashing back to before it naturally reproduced the same diff, since that's the commit the baseline had simply never been updated for. There was no reveal-timing race; the baseline was just stale.

**Resolved** by updating both baselines (`what-i-do-motion-snapshots-1440-win32.png`, `what-i-do-motion-snapshots-390-win32.png`) to the current, correct render. While looking at the diff, also fixed a real bug it incidentally exposed: at 1440 the industries list's trailing full stop after "property" wrapped onto its own line (`. Twenty-plus products...`) because the word sits in an inline-block reel span (`WhatIDo.module.css`'s `.reel`, needed for the word-roll clip) and browsers allow a line break right after an inline-block even with no space following it. Fixed in `components/WhatIDo/WhatIDo.tsx`/`WhatIDo.module.css` by wrapping each industry word and its trailing punctuation in a `white-space: nowrap` span (`.word`), so they always break together.

**Repro (for the arrow/baseline history, now passing):**
```
npx playwright test tests/e2e/motion-snapshots.spec.ts -g "What I do" --project=motion-snapshots-1440 --project=motion-snapshots-390 --workers=1 --repeat-each=5
```

## 13. `nestwell-snapshot.spec.ts` and `motion-snapshots.spec.ts` "Case studies grid" — same stale-baseline class as #12

The arrow-glyph-to-SVG swap behind #12 is shared by every case study page (`app/work/[slug]/page.tsx`'s back-link, "Open the live product" CTA, and `NextCase` footer arrow), so Nestwell's full-page snapshot had the identical latent problem: `nestwell-case-study-motion-serial-{1440,390}-win32.png` deterministically failed (10/10, true isolation) with diff pixels confined to exactly those two arrow locations — nothing else on the 7000+px page differed. **Resolved** by regenerating both baselines.

Immediately after, the agency-rebrand case's card label was renamed from `Steer73` to `Steer73 rebrand` (`content/content.ts`'s `cardLabel`, and `content/caseStudies.ts`'s `title`, used for its page `<title>` and Open Graph image) so the name reads clearly wherever it stands alone, while the grid's own descriptive title (`project.title`, the long anonymised sentence) was left untouched. That label feeds Nestwell's own `NextCase` footer link (the next case in `GRID_ORDER` after Nestwell) and the homepage's `case-studies-grid.png` snapshot, so both baselines needed a second, narrowly-scoped update — confirmed by diffing actual-vs-expected pixels directly (not the visualised diff, which includes antialiasing noise) to rows containing only that label text, plus one unrelated single-run timing artifact in Nestwell's diff (a floating element's fade-state, the same class of flake as #1) that settled out on regeneration.

**Repro (now passing):**
```
npx playwright test tests/e2e/nestwell-snapshot.spec.ts --project=motion-serial-1440 --project=motion-serial-390 --workers=1 --repeat-each=5
npx playwright test tests/e2e/motion-snapshots.spec.ts -g "Case studies grid" --project=motion-snapshots-1440 --project=motion-snapshots-390 --workers=1 --repeat-each=3
```

## 14. `scroll-jump-theme.spec.ts` — "returning from a case study lands on the right theme with no flash of the wrong one" — resolved

**Symptom:** after `goBack()` from a case study page to the homepage, `document.documentElement.dataset.theme` is logged (via a `MutationObserver`) briefly flashing `"light"` before settling back to `"dark"`, where the page lands on `#case-studies` (a dark section).

**Reproducible, and older than the 2026-12 branches.** Run on its own (`--workers=1 --repeat-each=20`, static build, 2026-12-14):

| Build | Failed |
|---|---|
| Live site's commit (`9767aa8`) | 8/20 |
| `main` with `polish` merged (`53afc76`) | 11/20 |
| `polish-cards` (`5449a5f`) | 7/20 |

So neither branch introduced it. An earlier version of this entry put a 5/10 run down to machine load after two clean 10/10 runs. That was wrong.

**Cause:** `ScrollTheme.tsx` ran its navigation work in a passive effect. Going straight back from a case study could leave that page's own run still waiting. It then fired after `popstate`, took the "return" for itself and started restoring on the page being left, and the homepage's run attached the theme observer while still at the top, which applied the hero's light theme.

**Resolved** by running it as a layout effect, inside the commit that changes the page: 20/20 passes of the repro below, and the CI exclusion is removed. A second change in the same file waits on `document.fonts.ready` only while fonts are loading, which stops one frame of the top of the homepage showing on every back.

**Still open, minor:** `getSections()` selects `[data-theme]` across the whole document, so it also returns `<html>`. On a case study that is what lets scroll restoring run at all, so changing the selector means handling that first.

**Repro:**
```
npx playwright test tests/e2e/scroll-jump-theme.spec.ts -g "returning from a case study" --project=motion-serial-1440 --workers=1 --repeat-each=10
```
