"use client";

import dynamic from "next/dynamic";
import {
  startTransition,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";

import AppImage from "@/components/ui/app-image";
import LoadingSpinner from "@/components/ui/loading-spinner";
import { useCast } from "@/hooks/use-cast";
import { usePlayer } from "@/hooks/use-player";
import {
  AUDIO_PLAYBACK_STARTED_EVENT,
  VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
  VIDEO_PIP_REQUEST_FAILED_EVENT,
  VIDEO_PIP_STATE_CHANGED_EVENT,
  VIDEO_PLAYBACK_STARTED_EVENT,
  VIDEO_SEEK_REQUEST_EVENT,
  type VideoPictureInPictureChangedDetail,
  type VideoPlaybackStartedDetail,
  type VideoSeekRequestDetail,
} from "@/lib/playback-coordination";
import { cn } from "@/lib/utils";
import { publishVideoPlayback } from "@/lib/video-playback-state";

import { PlayerControls } from "./PlayerControls";
import {
  enterPiP,
  exitPiP,
  isPiPAvailable,
  isPiPSupported,
  isVideoInPiP,
} from "./pip";
import { lockVideoOrientation, unlockVideoOrientation } from "./useFullscreen";
import type { VideoPlayerProps, VideoPlayerState } from "./types";

const LazyNextVideoPlayer = dynamic(() => import("next-video/player"), {
  ssr: false,
});

const initialState: VideoPlayerState = {
  currentTime: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  isMuted: false,
  isPlaying: false,
  isBuffering: false,
  isPiP: false,
  playbackRate: 1,
};

const applyResumePosition = (video: HTMLVideoElement, resumeTime: number) => {
  if (
    resumeTime <= 0 ||
    !Number.isFinite(video.duration) ||
    video.duration <= 0
  ) {
    return;
  }

  video.currentTime = Math.min(resumeTime, Math.max(0, video.duration - 1));
};

const getBufferedEnd = (video: HTMLVideoElement) => {
  if (!video.buffered.length) return 0;
  try {
    return video.buffered.end(video.buffered.length - 1);
  } catch {
    return 0;
  }
};

const subscribeToNothing = () => () => undefined;
const getPiPEnabledSnapshot = isPiPAvailable;
const getPiPServerSnapshot = () => false;

export function VideoPlayer({
  src,
  mediaId,
  poster,
  title,
  loop = false,
  className,
  resumeTime = 0,
  autoPlay = false,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onError,
  onRetry,
  onResumeTimeChange,
  onClearResumeTime,
  isSurfaceVisible = true,
}: VideoPlayerProps) {
  const sourceId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastPersistedAtRef = useRef(0);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigationPendingTimerRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const hasAppliedResumeRef = useRef(false);
  const autoPlayAttemptedRef = useRef(false);
  const isPlaySessionActiveRef = useRef(false);
  const pendingPlayRef = useRef(autoPlay);
  const pendingSeekRef = useRef<number | null>(null);
  const isSurfaceVisibleRef = useRef(isSurfaceVisible);
  const navigationPendingRef = useRef(false);
  const pipStateRef = useRef(false);
  const [isActive, setIsActive] = useState(autoPlay);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  );
  const [state, setState] = useState(initialState);
  const [playbackError, setPlaybackError] = useState<Error | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { castKind, isCastAvailable, isCasting, toggleCast } = useCast({
    poster,
    title,
    mediaKey: src,
    mediaRef: videoRef,
    mediaElement: videoElement,
  });
  const isPiPEnabled = useSyncExternalStore(
    subscribeToNothing,
    getPiPEnabledSnapshot,
    getPiPServerSnapshot,
  );

  const attachVideo = useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;

    if (video) {
      video.preload = pendingPlayRef.current ? "auto" : "metadata";

      if (pendingPlayRef.current) {
        // Attempt play while the user activation is still valid. If the
        // browser blocks it, the metadata listener retries once.
        void video.play().catch(() => undefined);
      }
    }

    setVideoElement(video);
  }, []);

  useEffect(() => {
    hasAppliedResumeRef.current = false;
    autoPlayAttemptedRef.current = false;
    isPlaySessionActiveRef.current = false;
    pendingPlayRef.current = autoPlay;
    pendingSeekRef.current = null;
  }, [src, autoPlay]);

  const startPlayback = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      await video.play();
    } catch (error) {
      if (
        error instanceof DOMException &&
        (error.name === "AbortError" || error.name === "NotAllowedError")
      ) {
        setState((current) => ({
          ...current,
          isBuffering: false,
          isPlaying: false,
        }));
        return;
      }

      const playbackError =
        error instanceof Error ? error : new Error("Playback was blocked.");
      setPlaybackError(playbackError);
      setState((current) => ({ ...current, isBuffering: false }));
      onError?.(playbackError);
    }
  }, [onError]);

  const togglePlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) void startPlayback();
    else video.pause();
  }, [startPlayback]);

  const persistProgress = useCallback(
    (video: HTMLVideoElement, force = false) => {
      if (!force && Date.now() - lastPersistedAtRef.current < 1500) {
        return;
      }

      if (
        video.ended ||
        (video.duration > 0 && video.currentTime >= video.duration - 1)
      ) {
        onClearResumeTime?.();
      } else {
        onResumeTimeChange?.(video.currentTime, video.duration);
      }
      lastPersistedAtRef.current = Date.now();
    },
    [onClearResumeTime, onResumeTimeChange],
  );

  const publishState = useCallback(
    (video: HTMLVideoElement) => {
      if (!mediaId) return;

      const isPlaying = !video.paused && !video.ended;

      publishVideoPlayback({
        mediaId,
        currentTime: video.currentTime,
        isPlaying,
        isBuffering:
          isPlaying && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA,
        isMuted: video.muted || video.volume === 0,
      });
    },
    [mediaId],
  );

  const syncState = useCallback(
    (video: HTMLVideoElement, options?: { deferred?: boolean }) => {
      const isPlaying = !video.paused && !video.ended;

      publishState(video);

      const applyState = () =>
        setState((current) => ({
          ...current,
          currentTime: video.currentTime,
          duration: Number.isFinite(video.duration) ? video.duration : 0,
          buffered: getBufferedEnd(video),
          volume: video.volume,
          isMuted: video.muted,
          isPlaying,
          playbackRate: video.playbackRate,
          isPiP: isVideoInPiP(video),
        }));

      if (options?.deferred) {
        // Rendering progress while the surface is off-screen, in
        // picture-in-picture, or mid-navigation is wasted work, and those
        // renders restart any in-flight route transition, so heavy pages never
        // commit. Progress ticks also stay out of the urgent lane for the same
        // reason.
        if (
          !isSurfaceVisibleRef.current ||
          navigationPendingRef.current ||
          isVideoInPiP(video)
        ) {
          return;
        }
        startTransition(applyState);
        return;
      }

      applyState();
    },
    [publishState],
  );

  useEffect(() => {
    isSurfaceVisibleRef.current = isSurfaceVisible;
    navigationPendingRef.current = false;

    if (!isSurfaceVisible) return;

    const video = videoRef.current;
    if (video) syncState(video);
  }, [isSurfaceVisible, syncState]);

  useEffect(() => {
    const handleSeekRequest = (event: Event) => {
      const seconds = (event as CustomEvent<VideoSeekRequestDetail>).detail
        ?.seconds;
      if (!Number.isFinite(seconds)) return;

      pendingPlayRef.current = true;
      pendingSeekRef.current = seconds;

      const video = videoRef.current;
      if (!video) {
        setIsActive(true);
        return;
      }

      if (
        video.readyState >= HTMLMediaElement.HAVE_METADATA &&
        Number.isFinite(video.duration) &&
        video.duration > 0
      ) {
        video.currentTime = Math.min(Math.max(0, seconds), video.duration);
        pendingSeekRef.current = null;
        syncState(video);
      }

      void startPlayback();
    };

    window.addEventListener(VIDEO_SEEK_REQUEST_EVENT, handleSeekRequest);
    return () =>
      window.removeEventListener(VIDEO_SEEK_REQUEST_EVENT, handleSeekRequest);
  }, [startPlayback, syncState]);

  useEffect(
    () => () => {
      if (navigationPendingTimerRef.current) {
        clearTimeout(navigationPendingTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const video = videoElement;
    if (!video) return;

    const handlePlay = () => {
      syncState(video);

      if (!isPlaySessionActiveRef.current) {
        isPlaySessionActiveRef.current = true;
        const player = usePlayer.getState();
        player.pause();
        player.hidePlayerBar();
        window.dispatchEvent(
          new CustomEvent<VideoPlaybackStartedDetail>(
            VIDEO_PLAYBACK_STARTED_EVENT,
            { detail: { sourceId } },
          ),
        );
        onPlay?.();
      }

      setPlaybackError(null);
    };
    const handlePause = () => {
      isPlaySessionActiveRef.current = false;
      syncState(video);
      persistProgress(video, true);
      onPause?.();
    };
    const handleEnded = () => {
      isPlaySessionActiveRef.current = false;
      syncState(video);
      persistProgress(video, true);
      onEnded?.();
    };
    const handleTimeUpdate = () => {
      syncState(video, { deferred: true });
      onTimeUpdate?.(video.currentTime);
      persistProgress(video);
    };
    const handleWaiting = () => {
      setState((current) => ({ ...current, isBuffering: true }));
      publishState(video);
    };
    const handlePlaying = () => {
      setState((current) => ({
        ...current,
        isBuffering: false,
        isPlaying: true,
      }));
      publishState(video);
    };
    const handleError = () => {
      const error = new Error(
        video.error?.message || "Unable to load this video.",
      );
      setPlaybackError(error);
      setState((current) => ({ ...current, isBuffering: false }));
      publishState(video);
      onError?.(error);
    };
    const handleLoadedMetadata = () => {
      if (!hasAppliedResumeRef.current) {
        applyResumePosition(video, resumeTime);
        hasAppliedResumeRef.current = true;
      }

      if (pendingSeekRef.current !== null) {
        const target = pendingSeekRef.current;
        const media = videoRef.current;
        pendingSeekRef.current = null;
        if (media && Number.isFinite(media.duration) && media.duration > 0) {
          media.currentTime = Math.min(Math.max(0, target), media.duration);
        }
      }

      syncState(video);
      setPlaybackError(null);

      if (
        !autoPlayAttemptedRef.current &&
        (autoPlay || pendingPlayRef.current)
      ) {
        autoPlayAttemptedRef.current = true;
        pendingPlayRef.current = false;
        void startPlayback();
      }
    };
    // Safari fires both the standard events and webkitpresentationmodechanged
    // depending on the platform, so derive the state and only dispatch changes.
    const handlePresentationModeChange = () => {
      const isPiP = isVideoInPiP(video);
      syncState(video);
      if (pipStateRef.current === isPiP) return;

      pipStateRef.current = isPiP;
      window.dispatchEvent(
        new CustomEvent<VideoPictureInPictureChangedDetail>(
          VIDEO_PIP_STATE_CHANGED_EVENT,
          { detail: { sourceId, isPiP } },
        ),
      );
    };
    const handleBeforeNavigation = () => {
      // Suppress progress rendering until the route commits (or this click
      // turns out not to navigate). The surface is invisible either way.
      navigationPendingRef.current = true;
      if (navigationPendingTimerRef.current) {
        clearTimeout(navigationPendingTimerRef.current);
      }
      navigationPendingTimerRef.current = setTimeout(() => {
        navigationPendingRef.current = false;
        navigationPendingTimerRef.current = null;
      }, 5000);

      if (isVideoInPiP(video)) return;
      if (!isPiPSupported(video) || video.paused || video.ended) {
        return;
      }

      void enterPiP(video).catch(() => {
        window.dispatchEvent(new Event(VIDEO_PIP_REQUEST_FAILED_EVENT));
      });
    };
    const sync = () => syncState(video, { deferred: true });

    const media = videoRef.current;
    if (media) {
      media.playsInline = true;
      media.loop = loop;
    }
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("progress", sync);
    video.addEventListener("durationchange", sync);
    video.addEventListener("volumechange", sync);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("playing", handlePlaying);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("error", handleError);
    video.addEventListener(
      "enterpictureinpicture",
      handlePresentationModeChange,
    );
    video.addEventListener(
      "leavepictureinpicture",
      handlePresentationModeChange,
    );
    video.addEventListener(
      "webkitpresentationmodechanged",
      handlePresentationModeChange,
    );
    window.addEventListener(
      VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
      handleBeforeNavigation,
    );

    pipStateRef.current = isVideoInPiP(video);
    syncState(video);
    if (!video.paused) handlePlay();
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      handleLoadedMetadata();
    }

    return () => {
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("progress", sync);
      video.removeEventListener("durationchange", sync);
      video.removeEventListener("volumechange", sync);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("error", handleError);
      video.removeEventListener(
        "enterpictureinpicture",
        handlePresentationModeChange,
      );
      video.removeEventListener(
        "leavepictureinpicture",
        handlePresentationModeChange,
      );
      video.removeEventListener(
        "webkitpresentationmodechanged",
        handlePresentationModeChange,
      );
      window.removeEventListener(
        VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
        handleBeforeNavigation,
      );
    };
  }, [
    autoPlay,
    loop,
    onEnded,
    onError,
    onPause,
    onPlay,
    onResumeTimeChange,
    onClearResumeTime,
    onTimeUpdate,
    persistProgress,
    publishState,
    resumeTime,
    sourceId,
    src,
    startPlayback,
    syncState,
    videoElement,
  ]);

  useEffect(() => {
    const video = videoElement;
    if (!video) return;
    const pause = () => video.pause();
    const pauseOtherVideo = (event: Event) => {
      const detail = (event as CustomEvent<VideoPlaybackStartedDetail>).detail;
      if (detail?.sourceId !== sourceId) pause();
    };
    const persist = () => persistProgress(video, true);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") persist();
    };

    window.addEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
    window.addEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
      window.removeEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [persistProgress, sourceId, videoElement]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 640px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);

      if (!active) void unlockVideoOrientation(window.screen);
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const handleVideoClick = useCallback(() => {
    if (isMobile) return;
    togglePlayback();
  }, [isMobile, togglePlayback]);

  const handlePlayerActivity = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    if (state.isPlaying) {
      controlsTimerRef.current = setTimeout(
        () => setControlsVisible(false),
        2800,
      );
    }
  }, [state.isPlaying]);

  useEffect(() => {
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    if (!state.isPlaying) {
      // The control visibility is already driven by the current playback state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setControlsVisible(true);
      return;
    }
    controlsTimerRef.current = setTimeout(
      () => setControlsVisible(false),
      2800,
    );
    return () => {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    };
  }, [state.isPlaying]);

  useEffect(
    () => () => {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    },
    [],
  );

  const setVolume = useCallback(
    (volume: number) => {
      const video = videoRef.current;
      if (!video) return;
      video.volume = Math.max(0, Math.min(1, volume));
      video.muted = volume === 0;
      syncState(video);
    },
    [syncState],
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    syncState(video);
  }, [syncState]);

  const setPlaybackRate = useCallback(
    (rate: number) => {
      const video = videoRef.current;
      if (!video) return;
      video.playbackRate = rate;
      syncState(video);
    },
    [syncState],
  );

  const seekTo = useCallback(
    (time: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(time)) return;
      video.currentTime = Math.max(0, Math.min(video.duration || 0, time));
      syncState(video);
    },
    [syncState],
  );

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (document.fullscreenElement === container) {
        await document.exitFullscreen();
        await unlockVideoOrientation(window.screen);
      } else {
        await container.requestFullscreen({ navigationUI: "hide" });
        if (window.matchMedia("(max-width: 640px)").matches) {
          await lockVideoOrientation(window.screen, "landscape");
        }
      }
    } catch (error) {
      console.error("Unable to change video fullscreen state:", error);
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !isPiPSupported(video)) return;

    try {
      if (isVideoInPiP(video)) {
        await exitPiP(video);
      } else {
        await enterPiP(video);
      }
    } catch (error) {
      console.error("Unable to change picture-in-picture state:", error);
      window.dispatchEvent(new Event(VIDEO_PIP_REQUEST_FAILED_EVENT));
    }
  }, []);

  const retry = useCallback(() => {
    const video = videoRef.current;
    onRetry?.();
    setPlaybackError(null);
    if (!video) return;

    video.load();
    void startPlayback();
  }, [onRetry, startPlayback]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-lg bg-black font-sans text-white shadow-2xl",
        className,
      )}
      onDoubleClick={() => void toggleFullscreen()}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return;
        if (
          event.target instanceof HTMLButtonElement ||
          event.target instanceof HTMLInputElement
        ) {
          return;
        }
        if (event.key === " " || event.key.toLowerCase() === "k") {
          event.preventDefault();
          togglePlayback();
        } else if (event.key.toLowerCase() === "m") {
          toggleMute();
        } else if (event.key === "ArrowLeft") {
          seekTo(state.currentTime - 5);
        } else if (event.key === "ArrowRight") {
          seekTo(state.currentTime + 5);
        } else if (event.key.toLowerCase() === "f") {
          void toggleFullscreen();
        }
      }}
      tabIndex={0}
      onPointerMove={handlePlayerActivity}
      onPointerDown={handlePlayerActivity}
    >
      {!isActive ? (
        <button
          type="button"
          onClick={() => {
            pendingPlayRef.current = true;
            setIsActive(true);
          }}
          className="absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-br from-black/25 to-black/65"
          aria-label="Load video player"
        >
          {poster && (
            <AppImage
              src={poster}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 60vw"
              className="object-contain"
            />
          )}
          <span className="absolute inset-0 bg-black/10" />
          <span className="relative flex size-16 items-center justify-center rounded-full bg-[var(--my-light-blue)] text-white shadow-lg transition-transform hover:scale-105">
            <AppImage
              src="/icons/play-custom.svg"
              alt=""
              width={30}
              height={30}
              className="brightness-0 invert"
            />
          </span>
        </button>
      ) : (
        <>
          <LazyNextVideoPlayer
            ref={attachVideo}
            src={src}
            poster={poster ?? undefined}
            title={title}
            aria-label={title}
            loop={loop}
            controls={false}
            playsInline
            onClick={handleVideoClick}
            className="h-full w-full object-contain"
            style={{ height: "100%", width: "100%" }}
          />
          {state.isBuffering && !isCasting && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <LoadingSpinner
                label="Buffering video"
                className="size-[30px] text-white"
              />
            </div>
          )}
          <PlayerControls
            state={state}
            isVisible={controlsVisible}
            isFullscreen={isFullscreen}
            isCasting={isCasting}
            isCastAvailable={isCastAvailable}
            castKind={castKind}
            isPiPEnabled={isPiPEnabled}
            onPlay={togglePlayback}
            onSeek={seekTo}
            onVolume={setVolume}
            onMute={toggleMute}
            onRate={setPlaybackRate}
            onPiP={() => void togglePiP()}
            onFullscreen={() => void toggleFullscreen()}
            onCast={() => void toggleCast()}
          />
          {playbackError && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center text-white">
              <p role="alert">{playbackError.message}</p>
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-black"
              >
                <ArrowCounterClockwiseIcon size={16} /> Retry
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
