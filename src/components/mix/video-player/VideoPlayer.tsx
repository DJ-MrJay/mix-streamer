"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  CircleNotchIcon,
  PauseIcon,
  PlayIcon,
  ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react";

import { usePlayer } from "@/hooks/use-player";
import {
  AUDIO_PLAYBACK_STARTED_EVENT,
  VIDEO_PLAYBACK_STARTED_EVENT,
  type VideoPlaybackStartedDetail,
} from "@/lib/playback-coordination";
import { cn } from "@/lib/utils";

import { PlayerControls } from "./PlayerControls";
import { useCast } from "./useCast";
import { useFullscreen } from "./useFullscreen";
import { useHls } from "./useHls";
import { useKeyboardShortcuts } from "./useKeyboardShortcuts";
import { useVideoPlayer } from "./useVideoPlayer";
import type { VideoPlayerProps } from "./types";

export function VideoPlayer({
  src,
  poster,
  title,
  autoPlay = false,
  muted = false,
  loop = false,
  preload = "metadata",
  className,
  castAppId,
  resumeTime = 0,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onError,
  onRetry,
  onResumeTimeChange,
  onClearResumeTime,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sourceId = useId();
  const [ready, setReady] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const {
    videoRef,
    state,
    setState,
    togglePlay,
    pauseVideo,
    seekTo,
    setVolume,
    toggleMute,
    setPlaybackRate,
    togglePiP,
  } = useVideoPlayer(
    {
      src,
      poster,
      title,
      autoPlay,
      muted,
      loop,
      preload,
      className,
      castAppId,
      resumeTime,
      onPlay,
      onPause,
      onEnded,
      onTimeUpdate,
      onError,
      onResumeTimeChange,
      onClearResumeTime,
    },
    () => setReady(true),
  );
  const { isFullscreen, toggleFullscreen } = useFullscreen(containerRef);
  const { levels, currentLevel, setQuality } = useHls(
    videoRef,
    src,
    () => setReady(true),
    (error) => {
      setState((current) => ({ ...current, error, isBuffering: false }));
      onError?.(error);
    },
    retryKey,
  );
  const { isCasting, isCastAvailable, toggleCast } = useCast({
    src,
    poster,
    title,
    appId: castAppId,
    videoRef,
  });
  const clickTimerRef = useRef<number | null>(null);
  const controlsTimerRef = useRef<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileControlsVisible, setMobileControlsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(max-width: 640px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current !== null) {
        window.clearTimeout(controlsTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const pause = () => videoRef.current?.pause();
    const pauseOtherVideo = (event: Event) => {
      const detail = (event as CustomEvent<VideoPlaybackStartedDetail>).detail;
      if (detail?.sourceId !== sourceId) pause();
    };
    window.addEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
    window.addEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
    return () => {
      window.removeEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
      window.removeEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
    };
  }, [sourceId, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let lastPersistedAt = 0;
    const persist = (force = false) => {
      if (!force && Date.now() - lastPersistedAt < 1500) {
        return;
      }

      if (
        video.ended ||
        (video.duration > 0 && video.currentTime >= video.duration - 1)
      )
        onClearResumeTime?.();
      else onResumeTimeChange?.(video.currentTime, video.duration);
      lastPersistedAt = Date.now();
    };
    const handleTimeUpdate = () => {
      onTimeUpdate?.(video.currentTime);
      persist();
    };
    const handlePause = () => {
      persist(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persist(true);
      }
    };
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("pause", handlePause);
    window.addEventListener("pagehide", handlePause);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("pause", handlePause);
      window.removeEventListener("pagehide", handlePause);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [onClearResumeTime, onResumeTimeChange, onTimeUpdate, videoRef]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const play = useCallback(async () => {
    const player = usePlayer.getState();
    player.pause();
    player.hidePlayerBar();
    window.dispatchEvent(
      new CustomEvent<VideoPlaybackStartedDetail>(
        VIDEO_PLAYBACK_STARTED_EVENT,
        { detail: { sourceId } },
      ),
    );
    try {
      await togglePlay();
    } catch (error) {
      const playbackError =
        error instanceof Error ? error : new Error("Playback was blocked.");
      setState((current) => ({
        ...current,
        error: playbackError,
        isBuffering: false,
        isPlaying: false,
      }));
      onError?.(playbackError);
    }
  }, [onError, setState, sourceId, togglePlay]);

  const pause = useCallback(() => {
    pauseVideo();
  }, [pauseVideo]);
  const retry = useCallback(() => {
    onRetry?.();
    setReady(false);
    setState((current) => ({ ...current, error: null, isBuffering: false }));
    setRetryKey((current) => current + 1);
    videoRef.current?.load();
  }, [onRetry, setState, videoRef]);
  const seekBy = useCallback(
    (seconds: number) =>
      seekTo(
        Math.max(0, Math.min(state.duration, state.currentTime + seconds)),
      ),
    [seekTo, state.currentTime, state.duration],
  );
  useKeyboardShortcuts({
    containerRef,
    videoRef,
    togglePlay: play,
    toggleMute,
    seekBy,
    toggleFullscreen,
  });

  const scheduleMobileControls = useCallback(() => {
    if (!isMobile || !state.isPlaying) return;
    setMobileControlsVisible(true);
    if (controlsTimerRef.current !== null) {
      window.clearTimeout(controlsTimerRef.current);
    }
    controlsTimerRef.current = window.setTimeout(() => {
      setMobileControlsVisible(false);
      controlsTimerRef.current = null;
    }, 2600);
  }, [isMobile, state.isPlaying]);

  const handleSurfaceClick = useCallback(() => {
    if (isMobile) {
      scheduleMobileControls();
      return;
    }

    if (state.isPlaying) {
      pause();
      return;
    }

    void play();
  }, [isMobile, pause, play, scheduleMobileControls, state.isPlaying]);

  const handleSurfaceDoubleClick = useCallback(() => {
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    if (isMobile) {
      toggleFullscreen();
      return;
    }
    toggleFullscreen();
  }, [isMobile, toggleFullscreen]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-lg bg-black shadow-2xl focus:outline-none",
        className,
      )}
    >
      <video
        ref={videoRef}
        poster={poster ?? undefined}
        preload={preload}
        playsInline
        loop={loop}
        aria-label={title}
        className="h-full w-full object-contain"
        onClick={handleSurfaceClick}
        onDoubleClick={handleSurfaceDoubleClick}
      />
      {!ready && !state.error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <CircleNotchIcon
            className="animate-spin text-white/80"
            aria-label="Loading video"
          />
        </div>
      )}
      {state.error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 p-6 text-center text-white">
          <p role="alert">{state.error.message}</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-black"
          >
            <ArrowCounterClockwiseIcon size={16} /> Retry
          </button>
        </div>
      )}
      {isMobile && ready && !state.error && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            if (state.isPlaying) {
              pause();
              return;
            }
            void play();
          }}
          className={`absolute inset-0 z-40 m-auto flex size-16 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 ${
            state.isPlaying && mobileControlsVisible
              ? "opacity-100"
              : !state.isPlaying
                ? "opacity-100"
                : "pointer-events-none opacity-0"
          } ${
            !state.isPlaying ? "bg-[var(--my-light-blue)]" : "bg-[var(--my-light-blue)]"
          }`}
          aria-label={state.isPlaying ? "Pause video" : "Play video"}
        >
          {state.isPlaying ? (
            <PauseIcon weight="fill" size={28} />
          ) : (
            <PlayIcon weight="fill" size={28} />
          )}
        </button>
      )}
      {state.isBuffering && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <CircleNotchIcon
            className="animate-spin text-white"
            aria-label="Buffering"
          />
        </div>
      )}
      <PlayerControls
        state={state}
        levels={levels}
        currentLevel={currentLevel}
        isFullscreen={isFullscreen}
        isCasting={isCasting}
        isMobile={isMobile}
        mobileControlsVisible={mobileControlsVisible}
        containerRef={containerRef}
        onPlay={play}
        onSeek={seekTo}
        onVolume={setVolume}
        onMute={toggleMute}
        onQuality={setQuality}
        onRate={setPlaybackRate}
        onPiP={togglePiP}
        onFullscreen={toggleFullscreen}
        onCast={isCastAvailable ? toggleCast : () => undefined}
      />
    </div>
  );
}
