'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './MyWork.module.css';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';
import Player, { type PlayerHandle } from '../Player/Player';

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
          Fully separate from NestwellClip's .clipDisc and Player's
          .playerDiscStripItem (Part 3, Step 4). */}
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

  // The disc row's entrance (tilt/scale/rotate in, then the idle float)
  // is owned by motion/ — see wireDiscRow in motion/reveal.ts — via the
  // data-anim="disc-row" attribute on the <ul> below. Nothing here
  // touches it; this component's own job is just the imperative
  // data-playing write above and the play/pause wiring below.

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

        <ul className={styles.discRow} ref={discRowRef} data-anim="disc-row">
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
