'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './MyWork.module.css';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';
import Player, { type PlayerHandle } from '../Player/Player';
import { whenNear, prefersReducedMotion } from '../../lib/motion';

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
  size: number;
  floatDelay?: string;
}) {
  return (
    <div
      className={styles.discCase}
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
          nothing else ever touches its transform — see MyWork.module.css. */}
      <span className={styles.discImgOuter}>
        <img
          src={asset(discImage)}
          alt={alt}
          width={480}
          height={480}
          loading="lazy"
          decoding="async"
          className={styles.discImgInner}
        />
      </span>
    </div>
  );
});

export default function MyWork() {
  const featured = getFeaturedProjects();
  const nestwell = featured[0];
  const rest = featured.slice(1);
  const router = useRouter();
  const playerRef = useRef<PlayerHandle>(null);
  const [startWithSound, setStartWithSound] = useState(false);
  const [nestwellPlaying, setNestwellPlaying] = useState(false);

  const discRowRef = useRef<HTMLUListElement>(null);
  const nestwellButtonRef = useRef<HTMLButtonElement>(null);

  // The one and only place data-playing is ever written: an imperative
  // DOM write on the actual play/pause boundary, not a value baked into
  // JSX on every render. The CSS spin (MyWork.module.css) keys off this
  // attribute via animation-play-state — toggling it is the only thing
  // ever allowed to touch the spinning disc or its ancestors, so the
  // animation's own clock is never disturbed by anything else re-rendering.
  useEffect(() => {
    const btn = nestwellButtonRef.current;
    if (!btn) return;
    if (nestwellPlaying) btn.setAttribute('data-playing', 'true');
    else btn.removeAttribute('data-playing');
  }, [nestwellPlaying]);

  // Avoids useSearchParams(), which would force this whole section out of
  // the static export's prerendered HTML and into a client-only Suspense
  // fallback. Synced on mount and on the browser back/forward gesture; our
  // own open/close handlers below update it directly for instant feedback.
  useEffect(() => {
    function syncFromUrl() {
      setStartWithSound(new URLSearchParams(window.location.search).get('play') === 'nestwell');
    }
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // Entrance: the five discs rise strongly (y 140, tilted -14deg, scaled
  // down, back.out overshoot) with their outcome labels following 0.15s
  // behind each one, then (only once settled) the idle float kicks in —
  // CSS keeps the float animation paused by default specifically so this
  // can gate it. The hidden starting state lives in CSS (MyWork.module.css,
  // html.js [data-anim='disc']), applied before first paint, never set
  // here after the row has already rendered — this tween only ever
  // animates FROM that CSS state TO rest, and clears its own inline style
  // on completion so nothing lingers to fight the hover/idle-float CSS.
  // Fires the moment the row is 25% visible, including immediately on
  // mount if it's already that visible when the loader hands over — never
  // waiting for a later scroll past an already-visible row.
  useEffect(() => {
    const row = discRowRef.current;
    if (!row) return;
    if (prefersReducedMotion()) {
      row.dataset.floatOn = '1';
      return;
    }

    const discs = Array.from(row.querySelectorAll<HTMLElement>(`.${styles.discStage}`));
    const outcomes = Array.from(row.querySelectorAll<HTMLElement>(`.${styles.discOutcome}`));
    if (discs.length === 0) return;

    let cancelled = false;
    let io: IntersectionObserver | undefined;
    whenNear(row).then(({ gsap }) => {
      if (cancelled) return;
      io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          const tl = gsap.timeline({
            onComplete: () => {
              row.dataset.floatOn = '1';
              gsap.set([...discs, ...outcomes], { clearProps: 'opacity,transform' });
            },
          });
          tl.to(discs, {
            y: 0,
            rotate: 0,
            scale: 1,
            opacity: 1,
            duration: 1.0,
            stagger: 0.12,
            ease: 'back.out(1.6)',
          });
          tl.to(outcomes, { opacity: 1, duration: 0.4, stagger: 0.12, delay: 0.15 }, 0);
        },
        { threshold: 0.25 }
      );
      io.observe(row);
    });

    return () => {
      cancelled = true;
      io?.disconnect();
    };
  }, []);

  function pickDesktopDisc(slug: string) {
    if (slug === nestwell.slug) {
      playerRef.current?.unmuteAndPlay();
      return;
    }
    router.push(`/work/${slug}/`);
  }

  function pickMobileDisc(slug: string) {
    if (slug === nestwell.slug) {
      router.push(`/?play=${slug}`, { scroll: false });
      setStartWithSound(true);
      return;
    }
    router.push(`/work/${slug}/`);
  }

  function closeMobilePlayer() {
    router.replace('/', { scroll: false });
    setStartWithSound(false);
  }

  return (
    <section id="work" className={styles.work} aria-label="My work" data-theme="panel">
      <div className="page-container">
      <div className={styles.header}>
        <div>
          {/* The heading's top half sits in the first screen (see Hero's
              height), so it rises in with the hero at the end of the
              loader (Loader.tsx heroIn()) rather than as a scroll reveal —
              it would already be on screen when any scroll-based trigger
              could fire. Same hidden-until-loader mechanism as the hero's
              own kicker/sub: [data-reveal] is opacity:0 while
              data-loader='pending' (globals.css), set before first paint. */}
          <h2 className={styles.title}>
            <span className={styles.titleClip}>
              <span className={styles.titleInner} data-reveal="mywork-title">
                My work.
              </span>
            </span>
          </h2>
        </div>
        <p className={styles.desc} data-anim="body">
          Tap a case for a 30-second walkthrough, in my own voice.
        </p>
      </div>

      <div className={styles.bodyDesktop}>
        <Player ref={playerRef} placement="tv" startWithSound={startWithSound} onPlayingChange={setNestwellPlaying} />

        <ul className={styles.discRow} ref={discRowRef}>
          <li className={styles.discItem}>
            <button
              ref={nestwellButtonRef}
              type="button"
              onClick={() => pickDesktopDisc(nestwell.slug)}
              className={styles.discLink}
            >
              <span className={styles.srOnly}>Play {nestwell.title} clip</span>
              <span className={styles.discStage} data-anim="disc" aria-hidden="true">
                <DiscCase discImage={nestwell.discImage!} alt="" size={170} />
              </span>
              <span className={styles.nowPlaying}>● NOW PLAYING</span>
              <span className={styles.discOutcome} data-anim="disc-outcome">
                {nestwell.outcome}
              </span>
            </button>
          </li>
          {rest.map((project, i) => (
            <li className={styles.discItem} key={project.slug}>
              <button
                type="button"
                onClick={() => pickDesktopDisc(project.slug)}
                className={styles.discLink}
              >
                <span className={styles.srOnly}>Open {project.title} case study</span>
                <span className={styles.discStage} data-anim="disc" aria-hidden="true">
                  <DiscCase
                    discImage={project.discImage!}
                    alt=""
                    size={170}
                    floatDelay={`-${1.6 + i}s`}
                  />
                </span>
                <span className={styles.discLabel}>
                  {String(i + 2).padStart(2, '0')}{' '}
                  {(project.shortTitle ?? project.title).toUpperCase()}
                </span>
                <span className={styles.discOutcome} data-anim="disc-outcome">
                  {project.outcome}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <p className={styles.scrollMore}>
          Scroll for more work <span aria-hidden="true">↓</span>
        </p>
      </div>
      </div>

      <div className={styles.bodyMobile}>
        <ul className={styles.cardRail}>
          {featured.map((project, i) => (
            <li className={styles.card} key={project.slug} data-anim="card">
              <button
                type="button"
                onClick={() => pickMobileDisc(project.slug)}
                className={styles.cardButton}
              >
                <span className={styles.srOnly}>
                  {project.slug === nestwell.slug
                    ? `Play ${nestwell.title} clip`
                    : `Open ${project.title} case study`}
                </span>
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
          Scroll for more work <span aria-hidden="true">↓</span>
        </p>
      </div>

      <Player placement="mobile" open={startWithSound} onClose={closeMobilePlayer} />
    </section>
  );
}
