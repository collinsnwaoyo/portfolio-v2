'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './MyWork.module.css';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';
import Player, { type PlayerHandle } from '../Player/Player';
import { loadMotion, prefersReducedMotion } from '../../motion/engine';
import { scrubGhostReveal } from '../../motion/reveal';
import { ThemeKey, ScrubTarget, DiscAnim } from '../../motion/state';
import ArrowGlyph from '../Icons/ArrowGlyph';

// Memoised so a MyWork re-render for an unrelated reason (e.g. the mobile
// player's open/close state) can never touch this subtree — its props
// never change for a given disc, so there is nothing to re-render for in
// the first place, but the spinning disc's DOM node staying untouched is
// exactly what keeps its CSS animation's own clock running undisturbed.
const DiscCase = memo(function DiscCase({
  discImage,
  alt,
  size,
  floatDelay,
}: {
  discImage: string;
  alt: string;
  // Omitted by the desktop disc row's own call sites below: its
  // CSS (.myworkDiscCase's width/height) sizes the disc responsively
  // from --disc-size instead (Part 3, Step 10) — an inline style here
  // would win over that and pin it back to a fixed size. The mobile
  // card rail still passes a fixed size; its own layout isn't subject
  // to the same narrow-desktop overflow.
  size?: number;
  floatDelay?: string;
}) {
  return (
    <div
      className={styles.myworkDiscCase}
      style={{ width: size, height: size, animationDelay: floatDelay }}
    >
      <img
        src={asset('/images/objects/case.webp')}
        alt=""
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        className={styles.caseImg}
      />
      {/* Outer: position, hover slide-out. Inner: spin, pure CSS, and
          nothing else ever touches its transform — see MyWork.module.css.
          Fully separate from Player's .playerDiscStripItem (Part 3, Step 4). */}
      <span className={styles.myworkDiscImgOuter}>
        <img
          src={asset(discImage)}
          alt={alt}
          width={480}
          height={480}
          loading="lazy"
          decoding="async"
          className={styles.myworkDiscSpinner}
        />
      </span>
    </div>
  );
});

export default function MyWork() {
  const featured = getFeaturedProjects();
  const nestwell = featured[0];
  const router = useRouter();
  const playerRef = useRef<PlayerHandle>(null);
  const [startWithSound, setStartWithSound] = useState(false);
  const [mobileSlug, setMobileSlug] = useState(nestwell.slug);
  const [desktopPlaying, setDesktopPlaying] = useState(false);
  // Which disc the TV is currently showing — drives the spinning-disc
  // attribute and the "NOW PLAYING" badge below, independently of which
  // disc was playing when the page loaded (always Nestwell).
  const [activeSlug, setActiveSlug] = useState(nestwell.slug);

  const discRowRef = useRef<HTMLUListElement>(null);
  const discButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);

  // The one and only place data-playing is ever written: an imperative
  // DOM write on the actual play/pause boundary, not a value baked into
  // JSX on every render. The CSS spin (MyWork.module.css) keys off this
  // attribute via animation-play-state — toggling it is the only thing
  // ever allowed to touch the spinning disc or its ancestors, so the
  // animation's own clock is never disturbed by anything else re-rendering.
  useEffect(() => {
    const btn = discButtonRefs.current[activeSlug];
    if (!btn) return;
    if (desktopPlaying) btn.setAttribute('data-playing', 'true');
    else btn.removeAttribute('data-playing');
    return () => btn.removeAttribute('data-playing');
  }, [desktopPlaying, activeSlug]);

  // Avoids useSearchParams(), which would force this whole section out of
  // the static export's prerendered HTML and into a client-only Suspense
  // fallback. Synced on mount and on the browser back/forward gesture; our
  // own open/close handlers below update it directly for instant feedback.
  useEffect(() => {
    function syncFromUrl() {
      const slug = new URLSearchParams(window.location.search).get('play');
      const isFeatured = featured.some((p) => p.slug === slug);
      setStartWithSound(isFeatured);
      if (isFeatured && slug) setMobileSlug(slug);
    }
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // The disc row's entrance (tilt/scale/rotate in, then the idle float)
  // is owned by motion/ — see wireDiscRow in motion/reveal.ts — via the
  // data-anim="disc-row" attribute on the <ul> below. Nothing here
  // touches it; this component's own job is just the imperative
  // data-playing write above and the play/pause wiring below.

  // The title and its explainer are a scrub, not a once:true trigger
  // (Part 3, Step 8) — wired here, not through motion/index.tsx's
  // generic once:true scan, since scrubGhostReveal needs to be live from
  // scrollY 0 itself, not gated behind an IntersectionObserver first
  // becoming near. Reduced motion skips the scrub and just shows the
  // final state — no ghost, no movement.
  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    if (prefersReducedMotion()) {
      title.style.opacity = '1';
      title.style.transform = 'none';
      if (descRef.current) {
        descRef.current.style.opacity = '1';
        descRef.current.style.transform = 'none';
      }
      return;
    }
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    loadMotion()
      .then((mod) => {
        if (cancelled) return;
        cleanup = scrubGhostReveal(title, descRef.current, mod);
      })
      // A rejected loadMotion() (GSAP failed to load) already got the
      // full fail-safe recovery from engine.ts itself — the ghost state
      // never progressing further is exactly what removing html.js
      // already fixes (globals.css's [data-scrub] rules are gated on
      // it too), nothing left to do here.
      .catch(() => {});
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  function pickDesktopDisc(slug: string) {
    setActiveSlug(slug);
    playerRef.current?.playSlug(slug);
  }

  function pickMobileDisc(slug: string) {
    router.push(`/?play=${slug}`, { scroll: false });
    setMobileSlug(slug);
    setStartWithSound(true);
  }

  function closeMobilePlayer() {
    router.replace('/', { scroll: false });
    setStartWithSound(false);
  }

  return (
    <section id="work" className={styles.work} aria-label="My work" data-theme={ThemeKey.Panel}>
      <div className="page-container">
      <div className={styles.header}>
        <div>
          {/* The heading's top half sits in the first screen as a
              "ghost" (opacity 0.2, offset 60px down — globals.css's
              [data-scrub] rule), scrubbed up to full opacity/position as
              the page scrolls (motion/reveal.ts's scrubGhostReveal,
              wired above) rather than a once:true scroll trigger — scroll
              back up and it returns to the ghost state. Part 3, Step 8.
              No clip-path mask here (unlike the loader-driven titles
              elsewhere): a 60px translate would run past the old
              titleClip wrapper's own (much narrower) clip region, which
              only ever needed to cover a descender, not a 60px offset. */}
          <h2 ref={titleRef} className={styles.title} data-scrub={ScrubTarget.MyworkTitle}>
            My work.
          </h2>
        </div>
        <p ref={descRef} className={styles.desc} data-scrub={ScrubTarget.MyworkDesc}>
          Tap a case for a 30-second walkthrough, in my own voice.
        </p>
      </div>

      <div className={styles.bodyDesktop}>
        <Player
          ref={playerRef}
          placement="tv"
          caseSlug={nestwell.slug}
          startWithSound={startWithSound}
          onPlayingChange={setDesktopPlaying}
        />

        <ul className={styles.discRow} ref={discRowRef} data-anim={DiscAnim.Row}>
          {featured.map((project, i) => {
            const isActive = project.slug === activeSlug;
            return (
              <li className={styles.discItem} key={project.slug}>
                <button
                  ref={(el) => {
                    discButtonRefs.current[project.slug] = el;
                  }}
                  type="button"
                  onClick={() => pickDesktopDisc(project.slug)}
                  className={styles.discLink}
                  aria-pressed={isActive && desktopPlaying}
                >
                  <span className={styles.srOnly}>
                    {isActive
                      ? desktopPlaying
                        ? `Pause ${project.shortTitle ?? project.title} clip`
                        : `Resume ${project.shortTitle ?? project.title} clip`
                      : `Play ${project.shortTitle ?? project.title} clip`}
                  </span>
                  <span className={styles.discStage} data-anim={DiscAnim.Disc} aria-hidden="true">
                    <DiscCase discImage={project.discImage!} alt="" floatDelay={i === 0 ? undefined : `-${1.6 + (i - 1)}s`} />
                  </span>
                  {isActive ? (
                    <span className={styles.nowPlaying}>
                      <span aria-hidden="true">{desktopPlaying ? '●' : '❚❚'}</span> {desktopPlaying ? 'NOW PLAYING' : 'PAUSED'}
                    </span>
                  ) : (
                    <span className={styles.discLabel}>
                      {String(i + 1).padStart(2, '0')} {(project.shortTitle ?? project.title).toUpperCase()}
                    </span>
                  )}
                  <span className={styles.discOutcome} data-anim={DiscAnim.Outcome}>
                    {project.outcome}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className={styles.scrollMore}>
          Scroll for more work <ArrowGlyph direction="down" />
        </p>
      </div>
      </div>

      <div className={styles.bodyMobile}>
        <ul className={styles.cardRail} data-scroll-ok="swipeable card rail">
          {featured.map((project, i) => (
            <li className={styles.card} key={project.slug} data-anim="card">
              <button
                type="button"
                onClick={() => pickMobileDisc(project.slug)}
                className={styles.cardButton}
              >
                <span className={styles.srOnly}>Play {project.shortTitle ?? project.title} clip</span>
                <span className={styles.cardArt} aria-hidden="true">
                  <DiscCase discImage={project.discImage!} alt="" size={230} />
                </span>
                <span className={styles.cardMeta}>
                  <span className={styles.cardIndex}>
                    {String(i + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
                  </span>
                  <span className={styles.cardTitle}>{project.shortTitle ?? project.title}</span>
                  <span className={styles.cardOutcome}>{project.outcome}</span>
                </span>
                <span className={styles.playPill} aria-hidden="true">
                  ▶ 0:30
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.swipeHint}>
          <span>Swipe for the other four</span>
          <span className={styles.swipeCount}>1 / {featured.length}</span>
        </div>
        <p className={styles.scrollMoreMobile}>
          Scroll for more work <ArrowGlyph direction="down" />
        </p>
      </div>

      <Player placement="mobile" caseSlug={mobileSlug} open={startWithSound} onClose={closeMobilePlayer} />
    </section>
  );
}
