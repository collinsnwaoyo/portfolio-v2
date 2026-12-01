# Motion Audit — Portfolio V2

Scope: Part 1 only (audit, no code changes, nothing reverted, nothing pushed). Current tree = `a101759` (HEAD).

---

## 1. Last stable commit

**`ed02abd` — 2026-11-27 23:46:40 +0100 — "Phase 5: shared Player, Nestwell clip rebuilt in site tokens, captions in their own band"**

This is the last commit before any scroll motion, intro loader, or GSAP existed in the codebase. The very next commit, `e6c3868` (2026-11-28 00:24, "Phases 6-8: scroll motion, intro loader, and final pages/budgets"), is where GSAP/ScrollTrigger/SplitText, the intro loader, and the whole motion layer were introduced in one pass. Every commit since has been a patch on top of that pass:

```
a101759 2026-12-01 02:54  Fix reveal-flash CSS scoping, disc spin re-render, and back/forward scroll
1ae7c31 2026-12-01 00:54  Production fixes: loader flash, disc spin/entrance, fold, dock, clipping
c678592 2026-11-30 17:41  Final polish pass: copy, discs, audio sync, grid, and content
cc7dcb2 2026-11-30 12:31  Motion and polish pass across the whole site
086e766 2026-11-29 00:47  Calibrate Lighthouse budgets to measured reality
60dfb6e 2026-11-29 00:39  Fix Lighthouse check methodology, lazy-load GSAP per section
6e36b46 2026-11-28 15:06  Review-list fixes and GSAP scroll theme
57faa37 2026-11-28 09:22  Fix flaky Lighthouse accessibility failure from the loader's hero reveal
e6c3868 2026-11-28 00:24  Phases 6-8: scroll motion, intro loader, and final pages/budgets
ed02abd 2026-11-27 23:46  Phase 5: shared Player, Nestwell clip rebuilt in site tokens, captions in their own band
```

Not reverted. Flagging only, per instructions.

---

## 2. Full animation inventory

Four systems appear in this codebase. Naming them once, since the table below refers to them by these names:

- **CSS-keyframes** — `@keyframes` + `animation:`, usually gated by `animation-play-state` rather than class add/remove.
- **CSS-transition** — plain `transition:` on hover/focus/active or a JS-written inline style/attribute.
- **GSAP** — `gsap.to/set/timeline`, `ScrollTrigger`, `SplitText` (dynamically imported per-section via `whenNear()`/`loadMotion()`).
- **WAAPI/raw-rAF** — native `Element.animate()`, or a `requestAnimationFrame` loop writing inline styles by hand (no library).

| File | Element | Property | System | Trigger |
|---|---|---|---|---|
| `app/layout.tsx` (head script) | `<html>` | `classList.add('js')` | vanilla JS | Synchronous, blocking, pre-paint |
| `app/layout.tsx` (head script) | `window` | scroll position (`scrollTo(0,0)`) | vanilla JS | Once on load, and again on **every** `pageshow` (unless a hash is present) |
| `app/layout.tsx` (head script) | `<html data-loader>` | pending/done | vanilla JS | Once, synchronous, from `?intro`, `localStorage`, reduced-motion check |
| `app/layout.tsx` (inline `<style>`) | `#loader-overlay` | `display` | CSS rule (`html[data-loader='done']`) | Instant swap, no transition |
| `globals.css` | `#hero-photo`, `[data-reveal]` | `opacity` | CSS initial-state rule | `:root[data-loader='pending']` |
| `globals.css` | `[data-anim='body']`, `[data-anim='card']` | `opacity`, `transform` | CSS initial-state rule | `html.js` |
| `globals.css` | `[data-reveal='image']` | `clip-path` | CSS initial-state rule | `html.js` |
| `Loader.tsx` | progress counter text | text content | WAAPI/raw-rAF | mount, once |
| `Loader.tsx` | loader window (`win`) | scale (5 frames) | WAAPI `.animate()` | mount sequence |
| `Loader.tsx` | `loaderEl` | clip-path wipe | WAAPI `.animate()` | end of intro |
| `Loader.tsx` | `win` → `#hero-photo` | scale/translate (Flip-style) | WAAPI `.animate()` | end of intro |
| `Loader.tsx` `heroIn()` | `[data-reveal='kicker'\|'sub'\|'mywork-title']` | `translateY(110%→0)` | WAAPI `.animate()`, staggered | end of intro |
| `Loader.tsx` `finish()`/`handleSkip()` | every `[data-reveal]` | `opacity`, `transform` | inline-style snap (not animated) | end of intro / skip |
| `Hero.module.css` `.track` | marquee text | `transform: translateX` | CSS-keyframes (`run` 70s) | always on, `prefers-reduced-motion:no-preference` |
| `Hero.module.css` `.lineClip`/`.lineInner` | kicker/sub | — (mask only) | — | n/a — animated by `Loader.tsx heroIn()` |
| `MyWork.module.css` `.discCase` | disc case | `transform` (float) | CSS-keyframes, `animation-play-state` toggled by `[data-float-on]` | set once by GSAP entrance `onComplete` |
| `MyWork.module.css` `.discImgInner` | nestwell disc | `transform: rotate` | CSS-keyframes, `animation-play-state` toggled by `[data-playing]` | imperative `useEffect` ref write, keyed on play/pause |
| `MyWork.module.css` `.discStage`/`.discImgOuter` | disc on hover | `transform`, `filter` | CSS-transition | `:hover`/`:focus-visible`/`:active` |
| `MyWork.module.css` `.discLabel` | label on hover | `color` | CSS-transition | `:hover`/`:focus-visible` |
| `MyWork.tsx` entrance | `[data-anim='disc']`, `[data-anim='disc-outcome']` | `opacity`, `transform` | GSAP timeline, from CSS-hidden state | IntersectionObserver (0.25) via `whenNear()` |
| `MyWork.tsx` `[data-reveal='mywork-title']` | "My work." heading | `translateY` | WAAPI (owned by `Loader.tsx heroIn()`) | end of intro — **not** a scroll reveal |
| `Player.module.css` `.tvPowerLine`/`.tvStatic` | TV power-on flourish | opacity/transform | CSS-keyframes | conditional React mount (`{poweringOn && …}`) |
| `Player.module.css` `.spinner` | unmute spinner | `transform: rotate` | CSS-keyframes | conditional React mount (`unmuteLoading`) |
| `Player.module.css` `.captionText` | caption text | `opacity` | CSS-transition, driven by `NestwellClip.render()`'s inline style write | every caption phrase change |
| `Player.module.css` `.endCard` | end-card | `opacity` | CSS-transition, class toggle | `ended` state |
| `Player.module.css` `.discStripItem` | mobile disc strip | `transform: rotate` | CSS-keyframes, `animation-play-state` toggled by `[data-spinning]` | imperative ref write, keyed on `playing` |
| `NestwellClip.tsx` camera (`camRef`) | internal "camera" pan/zoom | `transform` | raw-rAF, inline style per frame | `tick()` loop while `playing` |
| `NestwellClip.tsx` scenes | scene fade in/out | `opacity`, `transform` (portrait only) | raw-rAF, inline style per frame | `tick()` loop |
| `NestwellClip.tsx` cursor/ring/highlight/button | `[data-at]` elements | class toggle (`.in`/`.on`/`.go`) → triggers `NestwellClip.module.css`'s own `spin`/`ring`/`pulse` CSS-keyframes | class toggle driven by raw-rAF | `tick()` loop |
| `NestwellClip.tsx` captions | caption text/opacity | text + `opacity` (smoothed by Player's CSS-transition above) | raw-rAF, inline style per frame | `tick()` loop |
| `ScrollTheme.tsx` | `document.body` | `backgroundColor` | GSAP scrub timeline | per-section `ScrollTrigger` (`top 60%`→`top 10%`, scrub) |
| `ScrollTheme.tsx` (sync, not GSAP) | `document.body` | `backgroundColor`, `style.background` on sections | plain JS write | synchronous on mount/pathname-change, and reduced-motion `IntersectionObserver` |
| `ScrollTheme.tsx` | `[data-anim='label'\|'title']` lines | `yPercent` | GSAP + SplitText | `ScrollTrigger` (`top 85%`, once) |
| `ScrollTheme.tsx` | `[data-anim='body'\|'card']` | `y`, `opacity` | GSAP, from CSS-hidden state | same `ScrollTrigger` as the line reveal above (one trigger, two `gsap.to` calls) |
| `ScrollTheme.tsx` exit | label/title/body/card (same elements as above) | `y`, `opacity` | GSAP scrub timeline | separate `ScrollTrigger` (`bottom 90%`→`bottom 30%`, scrub) |
| `Everything.tsx` | `.tile` | `transform` (y), `clip-path` | `ScrollTrigger.batch`, from CSS-hidden state | `top 90%`, once |
| `Everything.tsx` | `.tileCoverInner` | `scale` | same `onEnter` callback as `.tile`, separate `gsap.to` | `top 90%`, once |
| `Everything.module.css` | `.tileCover::after` (hover ring) | `opacity` | CSS-transition | `:hover`/`:focus-visible` |
| `Everything.module.css` | `.tileCover` | `transform` (lift) | CSS-transition | `:hover`/`:focus-visible` |
| `Everything.module.css` | `.browserImg`/`.coverImageTag`/`.coverDiscDisc` | `transform` (zoom) | CSS-transition | `:hover`/`:focus-visible` (deliberately **not** on `.tileCoverInner` itself — see §3.C) |
| `Everything.module.css` | `.titleBar` | `transform` (slide up) | CSS-transition | `:hover`/`:focus-visible` |
| `WhatIDo.tsx` scrub | middle clause words | `color` | GSAP + SplitText, scrub | `ScrollTrigger` scrub (`top 70%`→`bottom 60%`) |
| `WhatIDo.tsx` reel | industry word roll | `yPercent` | GSAP timeline | hover/click/4s auto-timer |
| `ThinkPieces.tsx` | `.row` | `transform` (x), `opacity` | `ScrollTrigger.batch`, from CSS-hidden state | `top 85%`, once |
| `ThinkPieces.module.css` | `.row` hover | `padding-left`, `color` | CSS-transition | `:hover`/`:focus-visible` |
| `Contact.tsx` | "Let's build." chars | `yPercent` | GSAP + SplitText (chars, bespoke — not via `lib/motion.ts`) | `ScrollTrigger` (`top 85%`, once) |
| `CaseStudyMotion.tsx` | `[data-anim='title']` (h1) | `yPercent` | GSAP + SplitText, via `lib/motion.ts`'s `revealLines()` (a **third** implementation of the same line-reveal idea — see §3.C) | `ScrollTrigger`, once |
| `CaseStudyMotion.tsx` | `[data-reveal='image']` | `clip-path` | GSAP, from CSS-hidden state | `ScrollTrigger` (`top 85%`, once) |
| `CaseStudyMotion.tsx` | `[data-parallax]` (child of the image above) | `yPercent` | GSAP scrub | `ScrollTrigger` scrub (`top bottom`→`bottom top`) |
| `CaseStudyMotion.tsx` | `[data-count]` | a JS counter object's `value` → `el.textContent` | GSAP | `ScrollTrigger` (`top 85%`, once) |

---

## 3. Conflicts — elements driven by more than one system, or more than one tween on the same property

**A. Two independent owners of "where does the page land on `pageshow`."**
`app/layout.tsx`'s blocking head script registers its own `pageshow` listener that unconditionally calls `toTop()` (`scrollTo(0,0)`, unless a hash is present) — this fires on **every** `pageshow`, including a true browser back/forward-cache (bfcache) restore. `ScrollTheme.tsx` separately listens for `pageshow` to flag `lastNavWasBackForward`, and restores a *saved* scroll position — but only inside its `init()` effect, which is keyed on `[pathname]` and does **not** re-run on a bare bfcache `pageshow` (pathname hasn't changed, nothing re-triggers the effect). So on an actual bfcache restore, `layout.tsx`'s listener runs and wins by default, silently scrolling to top and defeating ScrollTheme's own scroll memory for exactly that case. (For the in-app case the user tested — browser back from a case study to `/#case-studies` — this doesn't fire, since that's a `popstate` from client-side routing, not a `pageshow`; `ScrollTheme.tsx` owns that path correctly. The conflict is real but narrower than "every back navigation.")

**B. Entrance and exit tweens in `ScrollTheme.tsx` both own `y`/`opacity` on the same `body`/`card` elements.**
The entrance `ScrollTrigger` (`top 85%`, once) tweens `[...body, ...cards]` to `{y:0, opacity:1}`. A second, separate `ScrollTrigger` (`bottom 90%`→`bottom 30%`, scrub) tweens the **same elements** to `{y:-40, opacity:0.4}` as the section leaves. They're sequenced by scroll position and don't normally overlap, but nothing guards against a short section where "85% from top" and "90% from bottom" are close together — in that case both tweens could be active on the same elements at once. Two tweens, one property, one element, no shared owner.

**C. Three separate implementations of "split text → clip-path mask → scroll-triggered line/char reveal."**
`ScrollTheme.tsx` builds its own inline SplitText+reveal for every section's `[data-anim='label'|'title']`. `lib/motion.ts`'s `revealLines()` is a second, separately-maintained version used only by `CaseStudyMotion.tsx`. `Contact.tsx` has a third, bespoke char-level version inline. None of these call each other — they're three copies of the same idea. Not a live bug, but exactly the "no single owner" pattern the regressions keep hitting.

**D. Every section loads GSAP independently of `ScrollTheme.tsx`, which also loads GSAP, for the same section.**
`MyWork.tsx`, `Everything.tsx`, `WhatIDo.tsx` (×2 — scrub and reel are separate `whenNear`/`loadMotion` calls), `ThinkPieces.tsx`, and `Contact.tsx` each independently call `whenNear()`/`loadMotion()` with their own `IntersectionObserver`, their own cancellation flag, and their own GSAP timeline — on top of `ScrollTheme.tsx` doing the exact same "watch, then dynamically import, then build a timeline" dance for the *same* sections' `data-anim="title"|"body"|"card"` elements. `loadMotion()`'s cached promise means the GSAP bundle itself is only fetched once, so this isn't a correctness bug today — but it means up to **six** independently-written trigger/load/tween blocks exist for what is conceptually one page, each capable of being patched without anyone noticing the others. This is the clearest concrete evidence for the "no single owner" root cause.

**E. Naming collision, not a real conflict — worth clearing up before Part 3.**
`NestwellClip.module.css` has its own internal `@keyframes spin` (a loading/disc-flip visual *inside* the TV screen's canvas), entirely separate from `MyWork.module.css`'s `discSpin` (the physical disc-case button) and `Player.module.css`'s `discStripSpin` (mobile strip). All three are correctly scoped to different elements/components and never touch each other — but a future "fix the disc spin" patch could easily target the wrong one by name alone.

**F. A third style-mutation system exists and isn't named anywhere else.**
Alongside CSS-keyframes and GSAP, `NestwellClip.tsx`'s entire camera/caption system is a hand-rolled `requestAnimationFrame` loop writing inline styles every frame (`camRef`, scene opacity/transform, cursor/ring/highlight, captions). It's fully contained inside the clip's own canvas and doesn't reach outside it, but it's a motion system in its own right and should be named as one in any target architecture, not lumped in with "GSAP" or "CSS."

---

## 4. Initial-state inventory — where, and whether it's pre-paint

**Pre-paint, CSS-gated (correct, confirmed safe after the `:global(.js)` fix):**
- `globals.css`: `[data-reveal]`/`#hero-photo` (via `:root[data-loader='pending']`); `[data-anim='body'|'card']`; `[data-reveal='image']`.
- `MyWork.module.css`: `[data-anim='disc'|'disc-outcome']`.
- `Everything.module.css`: `.tile`, `.tileCoverInner`.
- `ThinkPieces.module.css`: `.row`.

All of these are gated on `html.js`, added synchronously in `<head>` before paint. For a JS-enabled visitor these are genuinely hidden on the very first frame; for a no-JS visitor the class never appears and the content just shows. This part of the system is sound.

**Not pre-paint — set by a `gsap.set()` call that runs well after first paint, with no CSS fallback hiding the content in between:**
- `ScrollTheme.tsx`: every section's `[data-anim='label'|'title']` has **no** CSS pre-hide rule. It renders in its normal, final, fully-visible state at first paint. Only once that section's `IntersectionObserver` fires, GSAP+SplitText load, and `gsap.set(split.lines, {yPercent:100})` runs does the heading snap into its hidden starting position — then the scroll-triggered reveal plays it back in. For any section below the fold, this means: plain visible text → (on approach) sudden snap to hidden → scroll-triggered reveal. This is the same *class* of bug as the one fixed in round 2 for `[data-anim='body'|'card']`, just never extended to headings/labels, almost certainly because masking raw text via plain CSS requires knowing line-break positions in advance, which only SplitText can determine at runtime.
- `Contact.tsx`'s "Let's build." (chars) and `CaseStudyMotion.tsx`'s `revealLines()` title (h1) have the identical gap for the same reason.
- `WhatIDo.tsx`'s scrub clause: `gsap.set(words.words, {color:'var(--muted)'})` runs after SplitText wraps the words, well after paint. Before that, the clause renders in the heading's default ink color (it has no `.muted` wrapper, unlike the reel words), so there's a visible color flash from ink → muted the moment GSAP loads, before the scrub even starts.
- All `gsap.set(..., {clearProps: ...})` calls across the codebase (MyWork, Everything, ThinkPieces, CaseStudyMotion) are **cleanup**, not initial-state — they fire in `onComplete` after a reveal finishes, to remove inline styles so CSS hover/idle rules can take back over. These are correct and not part of this finding.

---

## 5. Scroll and theme ordering — load, reload, hash-load, back/forward

Sequence, in the order things actually run:

1. **Synchronous, in `<head>`, before paint** (`app/layout.tsx` inline script): add `js` class to `<html>`; set `history.scrollRestoration = 'manual'`; call `toTop()` once (scroll to 0 unless a hash is present); register a `pageshow` listener that calls `toTop()` again on every future pageshow; decide `data-loader` = `pending` or `done` from `?intro`, `localStorage['loader-played']`, and reduced-motion.
2. **Module load, before React mounts** (`ScrollTheme.tsx` top-level code): register module-scoped `popstate` and `pageshow` listeners that set `lastNavWasBackForward = true`.
3. **Hydration / mount** (`ScrollTheme.tsx`'s two effects, both keyed on `[pathname]`):
   a. Scroll-position save listeners attach (`scroll`, `pagehide`, `visibilitychange`, `click`/`keydown` capture).
   b. `init()` runs: reads `lastNavWasBackForward` and resets it; resolves a target (URL hash wins, else a saved scroll position if this was a back/forward landing, else `null`); if a target exists, forces `data-loader = 'done'`, waits for `document.fonts.ready`, then jumps (`scrollTo`/`scrollIntoView`); computes `currentSectionIndex`; applies that section's theme **synchronously** (no GSAP yet) and clears sections 0..startIndex's own background to transparent; then either sets up a reduced-motion `IntersectionObserver` (instant swaps, no GSAP) or lazily loads GSAP — immediately if the landing is already past section 1, otherwise behind an `IntersectionObserver` on section 1.
4. **Independently, once per mount, not pathname-aware** (`Loader.tsx`): checks `data-loader !== 'pending'` **once**, at mount, and renders nothing for the rest of the session if it isn't pending. This check runs *before* step 3b can possibly have set `data-loader='done'` on a back/forward landing (React mounts top-down, and `Loader` is a sibling of `ScrollTheme` in `app/layout.tsx`, mounted once) — in practice this doesn't collide today only because `Loader`'s own check already defaults to `'done'` for anyone who isn't on a genuinely fresh, unplayed visit.

**What's asymmetric by design vs. what's a gap:**
- `ScrollTheme.tsx` is pathname-aware (re-runs its whole setup on every route change, including a return to the same route); `Loader.tsx` is intentionally not (`a true one-time intro should only ever play once per session`) — this is a deliberate, documented asymmetry, not an oversight.
- The dual `pageshow` ownership in §3.A is a gap: `layout.tsx` and `ScrollTheme.tsx` each listen for `pageshow` for a different reason, and `layout.tsx`'s unconditional `toTop()` can run on a path `ScrollTheme.tsx` never gets a chance to react to (a bare bfcache restore with the same pathname).
- `currentSectionIndex()` and the synchronous transparency/theme application in step 3b are the only things standing between a fast scroller and a flash of the wrong body color before GSAP finishes loading for a back/forward landing deep in the page — this works today specifically because of the `startIndex > 0` early-fetch branch added in round 4 to fix exactly that case.

---

## 6. Root causes, in plain language

1. **Headings and labels were never given the same "hide before paint, reveal on scroll" treatment as the content around them.** Round 2 fixed this for body text, cards, discs, tiles, and rows by adding a CSS rule that hides them under `html.js` before anything renders. Section titles and labels (plus Contact's and the case-study's own headings) still rely on a `gsap.set()` that only runs once GSAP has loaded — which means they render fully visible first, then snap into a hidden position, then reveal. This is the same failure mode as the bug already fixed once, just not extended to every element that needed it.

2. **A CSS Modules footgun bit three different files the same way, and will bite again if nobody names the rule.** Writing `html.js` (not `html:global(.js)`) inside a `.module.css` file silently gets hashed into a scoped class that can never match the real `js` class on `<html>`. This has already been fixed in every file it currently affects, but nothing stops the next new component from reintroducing it, since it compiles cleanly and fails silently at runtime.

3. **The root layout holds two components that assume "mounts once," and only one of them was corrected.** `ScrollTheme` and `Loader` both live in `app/layout.tsx`, which never unmounts across a client-side route change. `ScrollTheme` was rewritten to be pathname-aware; `Loader` was deliberately left as a true one-shot. That's a reasonable design choice, but it means the codebase now has one persistent-root component that re-initializes per route and one that doesn't, and the only thing connecting them (`data-loader`) is set by both, read once by `Loader`, and re-set on every navigation by `ScrollTheme` — a pattern that's easy to get wrong the next time either file changes.

4. **Two unrelated systems both think they own "where the page lands when it comes back."** The blocking head script and `ScrollTheme.tsx` each listen for `pageshow` for their own reason, and the head script's handler runs first and unconditionally. It happens to not matter for the specific back-navigation case already tested, but it's a second, un-coordinated owner of scroll position sitting right next to the one that was carefully built to remember it.

5. **A CSS animation that gets toggled by adding/removing the whole `animation` rule restarts from 0% — this is now worked around everywhere it was found, but it's a trap, not a fix.** The discs and the mobile disc strip both now keep their `animation` declaration permanently on and toggle only `animation-play-state` via a separate attribute. That pattern works, but it only works because someone remembered to apply it in both places; any new always-on/sometimes-paused animation added later has to independently rediscover the same rule.

6. **There is no single place that owns "this element's motion."** Six different components (`MyWork`, `Everything`, `WhatIDo` ×2, `ThinkPieces`, `Contact`) each independently watch their own section, independently load GSAP, and independently build their own timeline — on top of `ScrollTheme.tsx` doing the exact same thing generically for every section's shared `data-anim` attributes. Three different files implement "split lines, mask with clip-path, reveal on scroll" as three separate, non-communicating pieces of code. The disc, the tile, and the row each reinvent the same "permanent animation + play-state toggle" pattern from scratch. None of this is wrong in isolation — every individual piece has been debugged and verified against production — but it means a motion fix in one file has no way of knowing what else is touching the same kind of element elsewhere, which matches exactly what "patches keep breaking earlier fixes" looks like from the outside.

**Toward a target architecture** (not a proposal to implement yet — Part 3 is explicitly deferred): the fixes already in place establish the right primitives — CSS owns every pre-paint hidden state it can express without needing to know layout at runtime (opacity, transform, clip-path, line hiding would need SplitText regardless); animations that get paused and resumed stay permanently declared and are only ever toggled via `animation-play-state` plus a single attribute; GSAP tweens only ever animate *from* a CSS-declared starting state *to* rest, and clean up their own inline styles on completion. What's missing is a single place that decides, per element, which of those primitives applies and wires the trigger — instead of six section components and one root-layout component each deciding that independently.
