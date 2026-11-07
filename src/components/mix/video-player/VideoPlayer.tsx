"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  PauseIcon,
  PlayIcon,
} from "@phosphor-icons/react";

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
  type VideoPictureInPictureChangedDetail,
  type VideoPlaybackStartedDetail,
} from "@/lib/playback-coordination";
import { cn } from "@/lib/utils";

import { PlayerControls } from "./PlayerControls";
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

export function VideoPlayer({
  src,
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
}: VideoPlayerProps) {
  const sourceId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playOnLoadRef = useRef(false);
  const lastPersistedAtRef = useRef(0);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isActive, setIsActive] = useState(autoPlay);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  );
  const [state, setState] = useState(initialState);
  const [playbackError, setPlaybackError] = useState<Error | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { isCastAvailable, isCasting, toggleCast } = useCast({
    poster,
    title,
    mediaKey: src,
    mediaRef: videoRef,
    mediaElement: videoElement,
  });

  const attachVideo = useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;
    setVideoElement(video);
  }, []);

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

  const syncState = useCallback((video: HTMLVideoElement) => {
    setState((current) => ({
      ...current,
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      buffered: getBufferedEnd(video),
      volume: video.volume,
      isMuted: video.muted,
      isPlaying: !video.paused && !video.ended,
      playbackRate: video.playbackRate,
      isPiP: document.pictureInPictureElement === video,
    }));
  }, []);

  const play = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      if (video.paused) await video.play();
      else video.pause();
    } catch (error) {
      const playbackError =
        error instanceof Error ? error : new Error("Playback was blocked.");
      setPlaybackError(playbackError);
      onError?.(playbackError);
    }
  }, [onError]);

  useEffect(() => {
    if (!videoElement) return;

    const handlePlay = () => {
      syncState(videoElement);
      const player = usePlayer.getState();
      player.pause();
      player.hidePlayerBar();
      window.dispatchEvent(
        new CustomEvent<VideoPlaybackStartedDetail>(
          VIDEO_PLAYBACK_STARTED_EVENT,
          { detail: { sourceId } },
        ),
      );
      setPlaybackError(null);
      onPlay?.();
    };
    const handlePause = () => {
      syncState(videoElement);
      persistProgress(videoElement, true);
      onPause?.();
    };
    const handleEnded = () => {
      syncState(videoElement);
      persistProgress(videoElement, true);
      onEnded?.();
    };
    const handleTimeUpdate = () => {
      syncState(videoElement);
      onTimeUpdate?.(videoElement.currentTime);
      persistProgress(videoElement);
    };
    const handleWaiting = () =>
      setState((current) => ({ ...current, isBuffering: true }));
    const handlePlaying = () =>
      setState((current) => ({
        ...current,
        isBuffering: false,
        isPlaying: true,
      }));
    const handleError = () => {
      const error = new Error(
        videoElement.error?.message || "Unable to load this video.",
      );
      setPlaybackError(error);
      setState((current) => ({ ...current, isBuffering: false }));
      onError?.(error);
    };
    const handleLoadedMetadata = () => {
      applyResumePosition(videoElement, resumeTime);
      syncState(videoElement);
      setPlaybackError(null);
      if (autoPlay || playOnLoadRef.current) {
        playOnLoadRef.current = false;
        void play();
      }
    };
    const handlePictureInPictureChange = (isPiP: boolean) => {
      syncState(videoElement);
      window.dispatchEvent(
        new CustomEvent<VideoPictureInPictureChangedDetail>(
          VIDEO_PIP_STATE_CHANGED_EVENT,
          { detail: { sourceId, isPiP } },
        ),
      );
    };
    const handleEnterPictureInPicture = () =>
      handlePictureInPictureChange(true);
    const handleLeavePictureInPicture = () =>
      handlePictureInPictureChange(false);
    const sync = () => syncState(videoElement);

    videoElement.preload = "none";
    videoElement.playsInline = true;
    videoElement.loop = loop;
    videoElement.addEventListener("play", handlePlay);
    videoElement.addEventListener("pause", handlePause);
    videoElement.addEventListener("ended", handleEnded);
    videoElement.addEventListener("timeupdate", handleTimeUpdate);
    videoElement.addEventListener("progress", sync);
    videoElement.addEventListener("durationchange", sync);
    videoElement.addEventListener("volumechange", sync);
    videoElement.addEventListener("waiting", handleWaiting);
    videoElement.addEventListener("playing", handlePlaying);
    videoElement.addEventListener("loadedmetadata", handleLoadedMetadata);
    videoElement.addEventListener(
      "enterpictureinpicture",
      handleEnterPictureInPicture,
    );
    videoElement.addEventListener(
      "leavepictureinpicture",
      handleLeavePictureInPicture,
    );
    videoElement.addEventListener("error", handleError);
    if (videoElement.readyState >= HTMLMediaElement.HAVE_METADATA) {
      handleLoadedMetadata();
    }

    return () => {
      videoElement.removeEventListener("play", handlePlay);
      videoElement.removeEventListener("pause", handlePause);
      videoElement.removeEventListener("ended", handleEnded);
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
      videoElement.removeEventListener("progress", sync);
      videoElement.removeEventListener("durationchange", sync);
      videoElement.removeEventListener("volumechange", sync);
      videoElement.removeEventListener("waiting", handleWaiting);
      videoElement.removeEventListener("playing", handlePlaying);
      videoElement.removeEventListener("loadedmetadata", handleLoadedMetadata);
      videoElement.removeEventListener(
        "enterpictureinpicture",
        handleEnterPictureInPicture,
      );
      videoElement.removeEventListener(
        "leavepictureinpicture",
        handleLeavePictureInPicture,
      );
      videoElement.removeEventListener("error", handleError);
    };
  }, [
    loop,
    autoPlay,
    onEnded,
    onError,
    onPause,
    onPlay,
    onResumeTimeChange,
    onClearResumeTime,
    onTimeUpdate,
    play,
    persistProgress,
    resumeTime,
    sourceId,
    syncState,
    videoElement,
  ]);

  useEffect(() => {
    if (!videoElement || !playOnLoadRef.current) return;
    playOnLoadRef.current = false;
    void play();
  }, [play, videoElement]);

  useEffect(() => {
    if (!videoElement) return;
    const pause = () => videoElement.pause();
    const enterPictureInPicture = () => {
      if (
        videoElement.paused ||
        videoElement.ended ||
        !document.pictureInPictureEnabled ||
        document.pictureInPictureElement === videoElement
      ) {
        return;
      }

      void videoElement.requestPictureInPicture().catch((error: unknown) => {
        console.error(
          "Unable to keep video playing in picture-in-picture:",
          error,
        );
        window.dispatchEvent(new Event(VIDEO_PIP_REQUEST_FAILED_EVENT));
      });
    };
    const pauseOtherVideo = (event: Event) => {
      const detail = (event as CustomEvent<VideoPlaybackStartedDetail>).detail;
      if (detail?.sourceId !== sourceId) pause();
    };
    const persist = () => persistProgress(videoElement, true);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") persist();
    };

    window.addEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
    window.addEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
    window.addEventListener(
      VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
      enterPictureInPicture,
    );
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener(AUDIO_PLAYBACK_STARTED_EVENT, pause);
      window.removeEventListener(VIDEO_PLAYBACK_STARTED_EVENT, pauseOtherVideo);
      window.removeEventListener(
        VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
        enterPictureInPicture,
      );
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
    const syncFullscreen = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const handleVideoClick = useCallback(() => {
    if (isMobile) return;
    void play();
  }, [isMobile, play]);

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
      } else {
        await container.requestFullscreen({ navigationUI: "hide" });
        if (window.matchMedia("(max-width: 640px)").matches) {
          await screen.orientation.lock("landscape").catch(() => undefined);
        }
      }
    } catch (error) {
      console.error("Unable to change video fullscreen state:", error);
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
      syncState(video);
    } catch (error) {
      console.error("Unable to change picture-in-picture state:", error);
    }
  }, [syncState]);

  const retry = useCallback(() => {
    onRetry?.();
    setPlaybackError(null);
    videoRef.current?.load();
  }, [onRetry]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-lg bg-black font-sans text-white",
        className,
      )}
      onDoubleClick={() => void toggleFullscreen()}
      onKeyDown={(event) => {
        if (
          event.target instanceof HTMLButtonElement ||
          event.target instanceof HTMLInputElement
        ) {
          return;
        }
        if (event.key === " " || event.key.toLowerCase() === "k") {
          event.preventDefault();
          void play();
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
            playOnLoadRef.current = true;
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
          {state.isBuffering && (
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
            onPlay={() => void play()}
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
