"use client";

import { useEffect, useRef, useState } from "react";
import { assetUrl } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { cx } from "./types";

/** Class names a brand supplies; the behaviour below is shared. */
export interface BrandVideoStyles {
  root?: string;
  poster?: string;
  video?: string;
  videoOn?: string;
  controls?: string;
  ctrl?: string;
}

interface Props {
  src: string | null | undefined;
  /** Optional lighter / vertical cut for phones and upright tablets. */
  mobileSrc?: string | null;
  /** Poster and fallback image: shown until the video plays, and instead of it if it can't load. */
  poster?: string | null;
  /** Alt text for the poster (videos here are decorative-with-overlay; the section carries the title). */
  alt?: string;
  styles: BrandVideoStyles;
  className?: string;
  /** Above the fold: load immediately instead of when scrolled near. */
  priority?: boolean;
  /** For carousels: only the visible slide may play. */
  active?: boolean;
  /** Show the sound / pause buttons. */
  controls?: boolean;
  /** Leave the sound button out (silent background film). */
  sound?: boolean;
}

const MOBILE = "(max-width: 767px), (orientation: portrait)";

/**
 * Cinematic background video.
 * - muted, looping, inline autoplay — but only while on screen, and never when
 *   the visitor prefers reduced motion or has Data Saver on (poster is shown instead);
 * - the file is only requested when the section approaches the viewport;
 * - a poster image sits underneath and stays if the video fails to load;
 * - sound and pause controls (WCAG 2.2.2) — unmuting one video mutes the others.
 */
export function BrandVideo({ src, mobileSrc, poster, alt = "", styles: st, className, priority, active = true, controls = true, sound = true }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [near, setNear] = useState(!!priority);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const [autoOk, setAutoOk] = useState(true);

  // Pick the source for this screen and decide whether autoplay is appropriate.
  useEffect(() => {
    const pick = () => setSource((mobileSrc && window.matchMedia(MOBILE).matches ? mobileSrc : src) || null);
    pick();
    const mq = window.matchMedia(MOBILE);
    mq.addEventListener?.("change", pick);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setAutoOk(!reduce && !saveData);
    return () => mq.removeEventListener?.("change", pick);
  }, [src, mobileSrc]);

  // Lazy load when near the viewport; play only while actually visible.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      setVisible(true);
      return;
    }
    const nearObs = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px 0px" });
    const visObs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    nearObs.observe(el);
    visObs.observe(el);
    return () => {
      nearObs.disconnect();
      visObs.disconnect();
    };
  }, []);

  // Only one video speaks at a time.
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== video.current && video.current) {
        video.current.muted = true;
        setMuted(true);
      }
    };
    window.addEventListener("tp-video-sound", onOther);
    return () => window.removeEventListener("tp-video-sound", onOther);
  }, []);

  // Playback is driven from here (no autoplay attribute), so off-screen videos never run.
  const wantPlay = !!source && near && visible && active && !failed && !userPaused && autoOk;
  useEffect(() => {
    const v = video.current;
    if (!v || !source || failed) return;
    if (wantPlay) {
      v.muted = muted;
      v.play().catch(() => setPlaying(false));
    } else if (!v.paused) {
      v.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantPlay, source, failed]);

  function toggleSound() {
    const v = video.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
    if (!next) {
      window.dispatchEvent(new CustomEvent("tp-video-sound", { detail: v }));
      setUserPaused(false);
      setAutoOk(true);
      v.play().catch(() => undefined);
    }
  }
  function togglePlay() {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      setUserPaused(false);
      setAutoOk(true);
      v.play().catch(() => undefined);
    } else {
      setUserPaused(true);
      v.pause();
    }
  }

  const showVideo = !!source && near && !failed;
  return (
    <div ref={root} className={cx(st.root, className)}>
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(poster)} alt={alt} className={st.poster} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} />
      ) : (
        <span className={st.poster} aria-hidden />
      )}
      {showVideo && (
        <video
          ref={video}
          key={source}
          className={cx(st.video, playing && st.videoOn)}
          src={assetUrl(source)}
          poster={poster ? assetUrl(poster) : undefined}
          muted={muted}
          loop
          playsInline
          preload={priority ? "auto" : "metadata"}
          disablePictureInPicture
          aria-hidden
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      )}
      {controls && showVideo && (
        <div className={st.controls}>
          <button type="button" className={st.ctrl} onClick={togglePlay} aria-label={playing ? t("video.pause") : t("video.play")}>
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            )}
          </button>
          {sound && <button type="button" className={st.ctrl} onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? t("video.soundOn") : t("video.soundOff")}>
            {muted ? (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
            )}
          </button>}
        </div>
      )}
    </div>
  );
}
