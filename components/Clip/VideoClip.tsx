'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, type RefObject } from 'react';
import styles from './VideoClip.module.css';
import { asset } from '../../lib/paths';
import { type ClipCaption } from '../../content/clipCaptions';

export interface ClipHandle {
  seek: (t: number) => void;
  restart: () => void;
  duration: number;
  /** Starts loading the video (metadata + media) without playing it, so
   * it's already buffered by the time playback actually starts. */
  preload: () => void;
  /** Whether the video can play through right now, i.e. whether an
   * unmute/play can take effect instantly rather than needing to wait. */
  isReady: () => boolean;
}

export interface VideoClipProps {
  mp4: string;
  webm: string;
  poster: string;
  vtt: string;
  duration: number;
  captions: ClipCaption[];
  variant: 'landscape' | 'portrait';
  playing: boolean;
  muted: boolean;
  /** Mobile only: caption text is written into this externally-owned
   * element instead, so the caller can place it in its own letterbox band
   * below the picture. Omit together with `showCaptions` unset to get
   * VideoClip's own toggleable bottom-scrim overlay instead (TV/dialog). */
  captionsRef?: RefObject<HTMLDivElement | null>;
  /** TV / dialog only: whether VideoClip's own caption overlay is visible.
   * Ignored (no overlay rendered at all) when `captionsRef` is given. */
  showCaptions?: boolean;
  onTimeUpdate?: (t: number) => void;
  onEnded?: () => void;
  /** Fires once the video becomes able to play through, so a caller that
   * asked to unmute/play before it was ready can finish the job. */
  onCanPlay?: () => void;
  className?: string;
}

const VideoClip = forwardRef<ClipHandle, VideoClipProps>(function VideoClip(
  { mp4, webm, poster, vtt, duration, captions, variant, playing, muted, captionsRef, showCaptions, onTimeUpdate, onEnded, onCanPlay, className },
  ref
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const loadedRef = useRef(false);
  const readyRef = useRef(false);
  const endedFiredRef = useRef(false);
  const capCueRef = useRef<ClipCaption | null>(null);
  const overlayCaptionsRef = useRef<HTMLDivElement>(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const onEndedRef = useRef(onEnded);
  const onCanPlayRef = useRef(onCanPlay);
  onTimeUpdateRef.current = onTimeUpdate;
  onEndedRef.current = onEnded;
  onCanPlayRef.current = onCanPlay;

  // The <source> children below let the browser pick WebM or MP4 itself;
  // this only flips `preload` and re-triggers that selection, so it never
  // fights the child-source mechanism the way setting `.src` directly would.
  function ensureLoaded() {
    const v = videoRef.current;
    if (!v || loadedRef.current) return;
    loadedRef.current = true;
    v.preload = 'auto';
    v.load();
  }

  function renderCaption(t: number) {
    const cue = captions.find((c) => t >= c.a && t < c.b) ?? null;
    if (cue === capCueRef.current) return;
    capCueRef.current = cue;
    if (captionsRef) {
      // Mobile: an always-visible external band — per-cue fade via inline
      // opacity, exactly as before.
      const caps = captionsRef.current;
      if (!caps) return;
      caps.textContent = cue ? cue.text : '';
      caps.style.opacity = cue ? '1' : '0';
      return;
    }
    // TV / dialog: VideoClip's own overlay. Whether it's shown at all is
    // the `showCaptions` toggle (a data attribute, below); this only ever
    // tracks which cue is current, via a second data attribute so the two
    // conditions can combine in CSS without one inline style fighting
    // the other.
    const caps = overlayCaptionsRef.current;
    if (!caps) return;
    caps.textContent = cue ? cue.text : '';
    caps.dataset.hasCue = cue ? 'true' : 'false';
  }

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v) return;
    renderCaption(v.currentTime);
    onTimeUpdateRef.current?.(v.currentTime);
    if (!endedFiredRef.current && v.currentTime >= duration - 0.05) {
      endedFiredRef.current = true;
      onEndedRef.current?.();
    }
  }

  function handleCanPlay() {
    readyRef.current = true;
    onCanPlayRef.current?.();
  }

  useImperativeHandle(
    ref,
    () => ({
      seek(t: number) {
        const v = videoRef.current;
        endedFiredRef.current = false;
        if (v) {
          try {
            v.currentTime = Math.max(0, Math.min(duration, t));
          } catch {
            /* ignore */
          }
        }
        renderCaption(t);
      },
      restart() {
        const v = videoRef.current;
        endedFiredRef.current = false;
        if (v) {
          try {
            v.currentTime = 0;
          } catch {
            /* ignore */
          }
        }
        renderCaption(0);
      },
      duration,
      preload() {
        ensureLoaded();
      },
      isReady() {
        return readyRef.current;
      },
    }),
    [duration]
  );

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
  }, [muted]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) {
      ensureLoaded();
      v.muted = muted;
      if (v.ended || v.currentTime >= duration - 0.05) {
        v.currentTime = 0;
        endedFiredRef.current = false;
      }
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    } else {
      v.pause();
    }
  }, [playing]);

  return (
    <div className={`${styles.screen} ${className ?? ''}`} data-variant={variant}>
      {/* Captions render live in the caller's own band from `captions`, never burned in. */}
      <video
        ref={videoRef}
        className={styles.video}
        poster={asset(poster)}
        muted={muted}
        playsInline
        preload="none"
        onTimeUpdate={handleTimeUpdate}
        onCanPlay={handleCanPlay}
      >
        <source src={asset(webm)} type="video/webm" />
        <source src={asset(mp4)} type="video/mp4" />
        <track kind="captions" srcLang="en" label="English" src={asset(vtt)} />
      </video>
      {!captionsRef && (
        <div
          ref={overlayCaptionsRef}
          className={styles.captionOverlay}
          data-visible={showCaptions ? 'true' : undefined}
          aria-live="off"
        />
      )}
    </div>
  );
});

export default VideoClip;
