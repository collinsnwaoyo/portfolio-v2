'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './Player.module.css';
import VideoClip, { type ClipHandle } from '../Clip/VideoClip';
import { getClip } from '../../content/clipCaptions';
import { nextFeaturedSlug } from '../../content/caseStudies';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';

export type PlayerPlacement = 'tv' | 'dialog' | 'mobile';

export interface PlayerHandle {
  /** Switches the active clip (if different from what's already playing)
   * and starts it unmuted — the single imperative entry point a disc
   * click or a case page's "Play the clip" button uses. */
  playSlug: (slug: string) => void;
}

interface PlayerProps {
  placement: PlayerPlacement;
  /** Which case's clip this placement starts on. For 'dialog' this is the
   * only clip it ever plays; 'tv' and 'mobile' can switch via their own
   * disc row. */
  caseSlug: string;
  open?: boolean;
  onClose?: () => void;
  startWithSound?: boolean;
  onPlayingChange?: (playing: boolean) => void;
}

function useIsNarrowViewport() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    setNarrow(mq.matches);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

const Player = forwardRef<PlayerHandle, PlayerProps>(function Player(
  { placement, caseSlug, open = true, onClose, startWithSound = false, onPlayingChange },
  ref
) {
  const router = useRouter();
  const clipRef = useRef<ClipHandle>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const captionsRef = useRef<HTMLDivElement>(null);
  const discStripRef = useRef<HTMLButtonElement>(null);
  const [activeSlug, setActiveSlug] = useState(caseSlug);
  const [muted, setMuted] = useState(!startWithSound);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [poweringOn, setPoweringOn] = useState(false);
  const [unmuteLoading, setUnmuteLoading] = useState(false);
  const unmuteLoadingRef = useRef(false);
  unmuteLoadingRef.current = unmuteLoading;
  const isNarrow = useIsNarrowViewport();

  // A 'dialog'/'mobile' placement reopening for a different case (a new
  // slug prop) always snaps back to that case's own clip.
  useEffect(() => {
    if (placement !== 'tv') setActiveSlug(caseSlug);
  }, [caseSlug, placement]);

  const clip = getClip(activeSlug) ?? getClip(caseSlug);

  useEffect(() => {
    onPlayingChange?.(playing);
  }, [playing, onPlayingChange]);

  // Same reasoning as MyWork's own disc: an imperative attribute write on
  // the actual play/pause boundary, never a value baked into className on
  // every render, so nothing but this toggle ever touches the spinning
  // disc and its CSS animation's clock is never disturbed.
  useEffect(() => {
    const el = discStripRef.current;
    if (!el) return;
    if (playing) el.setAttribute('data-spinning', 'true');
    else el.removeAttribute('data-spinning');
  }, [playing]);

  const variant: 'landscape' | 'portrait' =
    placement === 'mobile' ? 'portrait' : placement === 'tv' ? 'landscape' : isNarrow ? 'portrait' : 'landscape';

  // The mobile placement is the phone-only full-screen player: on a desktop
  // viewport the TV placement handles ?play=<slug> instead.
  const effectiveOpen = placement === 'mobile' ? open && isNarrow : open;

  useImperativeHandle(
    ref,
    () => ({
      playSlug(slug: string) {
        if (slug === activeSlug) {
          clipRef.current?.restart();
          setEnded(false);
          setMuted(false);
          setPlaying(true);
          return;
        }
        setActiveSlug(slug);
        setEnded(false);
        setMuted(false);
        setPlaying(true);
      },
    }),
    [activeSlug]
  );

  // TV: starts fetching the clip (preload="auto") once My work is within
  // one viewport of scrolling into view — well before the power-on
  // autoplay below needs it — so that by the time anyone can see it, it's
  // already buffered rather than just starting to load.
  useEffect(() => {
    if (placement !== 'tv') return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      () => {
        io.disconnect();
        clipRef.current?.preload();
      },
      { rootMargin: '0px 0px 100% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement]);

  // If an unmute was requested before the clip could play, this fires the
  // moment it becomes ready and finishes the job.
  function handleCanPlay() {
    if (unmuteLoadingRef.current) {
      setUnmuteLoading(false);
      setMuted(false);
    }
  }

  // TV: powers on (a brief white-line-then-static flourish), then autoplays
  // muted, once 40% of it has scrolled into view (skip for reduced motion,
  // which jumps straight to playing — the power-on is pure flourish, not
  // content).
  useEffect(() => {
    if (placement !== 'tv') return;
    if (typeof window === 'undefined') return;
    if (startWithSound) {
      setPlaying(true);
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          setPoweringOn(true);
          window.setTimeout(() => {
            setPoweringOn(false);
            setPlaying(true);
          }, 450);
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement, startWithSound]);

  // Dialog / mobile: start playing with sound the moment it opens (an explicit user gesture).
  useEffect(() => {
    if (placement === 'tv') return;
    if (effectiveOpen) {
      clipRef.current?.restart();
      setEnded(false);
      setMuted(false);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [effectiveOpen, placement, activeSlug]);

  // Focus trap + Escape for dialog / mobile.
  useEffect(() => {
    if (placement === 'tv' || !effectiveOpen) return;
    const root = rootRef.current;
    if (!root) return;
    const focusable = root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    focusable[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose?.();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [placement, effectiveOpen, onClose]);

  function handleEnded() {
    setEnded(true);
    setPlaying(false);
  }

  function handleToggleMute() {
    if (muted) {
      // Unmuting: the clip is already playing (muted) in sync, so this is
      // ever only flipping `.muted` on that live element — instant, no
      // restart — unless the clip itself isn't ready yet, in which case
      // the button shows its loading state and the unmute completes the
      // moment it can play (handleCanPlay above).
      setPlaying(true);
      if (clipRef.current?.isReady()) {
        setMuted(false);
      } else {
        setUnmuteLoading(true);
      }
    } else {
      setMuted(true);
      setUnmuteLoading(false);
    }
  }

  function openCaseStudy() {
    if (placement === 'dialog') {
      onClose?.();
      return;
    }
    router.push(`/work/${activeSlug}/`);
  }

  function replay() {
    clipRef.current?.restart();
    setEnded(false);
    setPlaying(true);
  }

  function goNext() {
    const next = nextFeaturedSlug(activeSlug);
    router.push(`/work/${next}/`);
  }

  function pickDisc(slug: string) {
    if (slug === activeSlug) {
      replay();
      return;
    }
    setActiveSlug(slug);
    setEnded(false);
    setMuted(false);
    setPlaying(true);
  }

  if (!clip) return null;

  const activeProject = getFeaturedProjects().find((p) => p.slug === activeSlug);

  const captionBand = (
    <div className={styles.captionBand}>
      <div ref={captionsRef} className={styles.captionText} aria-live="off" />
    </div>
  );

  const clipChrome = (
    <>
      <div className={styles.clipBox}>
        <VideoClip
          key={activeSlug}
          ref={clipRef}
          mp4={clip.mp4}
          webm={clip.webm}
          poster={clip.poster}
          duration={clip.duration}
          captions={clip.captions}
          variant={variant}
          playing={playing}
          muted={muted}
          captionsRef={captionsRef}
          onEnded={handleEnded}
          onCanPlay={handleCanPlay}
        />
      </div>
      <button
        type="button"
        className={styles.muteBtn}
        onClick={handleToggleMute}
        aria-label={unmuteLoading ? 'Turning sound on' : muted ? 'Turn sound on' : 'Mute'}
        aria-pressed={!muted}
      >
        {unmuteLoading ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : muted ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3Z" />
            <path d="M16 9l5 6M21 9l-5 6" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3Z" />
            <path d="M16 7a5 5 0 0 1 0 10M19 4a9 9 0 0 1 0 16" />
          </svg>
        )}
      </button>
      <div className={`${styles.endCard} ${ended ? styles.show : ''}`} inert={!ended}>
        {activeProject && (
          <div className={`${styles.endStats} ${styles.endStatsSingle}`}>
            <div className={`${styles.endStat} ${styles.accent}`}>
              <p className={`${styles.endValue} ${styles.accent}`}>{activeProject.title}</p>
              <p className={styles.endLabel}>{activeProject.outcome}</p>
            </div>
          </div>
        )}
        <div className={styles.endActions}>
          <button type="button" className={`${styles.endBtn} ${styles.endBtnPrimary}`} onClick={openCaseStudy}>
            Open the case study
          </button>
          <button type="button" className={styles.endBtn} onClick={replay}>
            Replay
          </button>
          <button type="button" className={styles.endBtn} onClick={goNext}>
            Next project
          </button>
        </div>
      </div>
    </>
  );

  if (placement === 'tv') {
    return (
      <div ref={rootRef} className={styles.tvWrap}>
        <div className={styles.tvBezelArea}>
          <div className={styles.tvScreenBox}>
            {clipChrome}
            {poweringOn && (
              <div className={styles.tvPowerOn} aria-hidden="true">
                <span className={styles.tvPowerLine} />
                <span className={styles.tvStatic} />
              </div>
            )}
          </div>
          {captionBand}
        </div>
        <img
          src={asset('/images/objects/tv.webp')}
          alt=""
          width={680}
          height={486}
          loading="lazy"
          decoding="async"
          className={styles.tvFrame}
        />
      </div>
    );
  }

  if (!effectiveOpen) return null;

  if (placement === 'dialog') {
    return (
      <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={`${activeProject?.title ?? ''} clip`}>
        <div ref={rootRef} className={`${styles.dialogBox} ${isNarrow ? styles.dialogBoxPortrait : ''}`}>
          <div className={styles.dialogClip}>{clipChrome}</div>
          {captionBand}
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            &#10005;
          </button>
        </div>
      </div>
    );
  }

  // mobile: full-screen, with a disc strip to switch project
  const featured = getFeaturedProjects();
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={`${activeProject?.title ?? ''} clip`}>
      <div ref={rootRef} className={styles.mobileBox}>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
          &#10005;
        </button>
        <div className={styles.mobileScreenWrap}>
          <div className={styles.mobileScreen}>{clipChrome}</div>
          {captionBand}
        </div>
        {activeProject && (
          <div className={styles.mobileMeta}>
            <p className={styles.mobileMetaTitle}>{activeProject.title}</p>
            <p className={styles.mobileMetaOutcome}>{activeProject.outcome}</p>
          </div>
        )}
        <ul className={styles.discStrip} data-scroll-ok="swipeable disc strip">
          {featured.map((project) => (
            <li key={project.slug}>
              <button
                ref={project.slug === activeSlug ? discStripRef : undefined}
                type="button"
                className={`${styles.playerDiscStripItem} ${project.slug === activeSlug ? styles.active : ''}`}
                style={project.discImage ? { backgroundImage: `url(${asset(project.discImage)})` } : undefined}
                onClick={() => pickDisc(project.slug)}
                aria-label={project.shortTitle ?? project.title}
                aria-current={project.slug === activeSlug ? 'true' : undefined}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

export default Player;
