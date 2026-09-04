"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from "react";

import { usePlayer } from "@/hooks/use-player";
import {
  AUDIO_PLAYBACK_STARTED_EVENT,
  VIDEO_PLAYBACK_STARTED_EVENT,
  type VideoPlaybackStartedDetail,
} from "@/lib/playback-coordination";

const VIDEO_RESUME_STORAGE_KEY_PREFIX = "mix-streamer-video-resume";
const videoResumeTimeChangeEvent = "mix-streamer-video-resume-change";
const fallbackResumeTimes = new Map<string, number>();

const canUseBrowserStorage = () => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
};

const getVideoResumeStorageKey = (mixId: string) =>
  `${VIDEO_RESUME_STORAGE_KEY_PREFIX}:${mixId}`;

const readPersistedResumeTime = (mixId: string) => {
  const storageKey = getVideoResumeStorageKey(mixId);

  if (!canUseBrowserStorage()) {
    return fallbackResumeTimes.get(storageKey) ?? 0;
  }

  try {
    const rawValue = window.localStorage.getItem(storageKey);

    if (!rawValue) {
      return fallbackResumeTimes.get(storageKey) ?? 0;
    }

    const parsedValue = Number.parseInt(rawValue, 10);
    return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 0;
  } catch (error) {
    console.error("Failed to read persisted video resume time:", error);
    return fallbackResumeTimes.get(storageKey) ?? 0;
  }
};

const subscribeToVideoResumeTimeChanges = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const storageKeyPrefix = `${VIDEO_RESUME_STORAGE_KEY_PREFIX}:`;

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null) {
      fallbackResumeTimes.clear();
      onStoreChange();
      return;
    }

    if (!event.key.startsWith(storageKeyPrefix)) {
      return;
    }

    if (event.newValue === null) {
      fallbackResumeTimes.delete(event.key);
    }

    onStoreChange();
  };

  const handleResumeTimeChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(videoResumeTimeChangeEvent, handleResumeTimeChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(
      videoResumeTimeChangeEvent,
      handleResumeTimeChange,
    );
  };
};

const getServerResumeTimeSnapshot = () => 0;

const usePersistedResumeTime = (mixId: string) =>
  useSyncExternalStore(
    subscribeToVideoResumeTimeChanges,
    () => readPersistedResumeTime(mixId),
    getServerResumeTimeSnapshot,
  );

const emitVideoResumeTimeChange = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(videoResumeTimeChangeEvent));
  }
};

export default function VideoPlayer({
  mixId,
  poster,
  title,
}: {
  mixId: string;
  poster: string | null;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sourceId = useId();
  const resumeTime = usePersistedResumeTime(mixId);
  const resumeTimeRef = useRef(resumeTime);
  const lastPersistedSecondRef = useRef<number | null>(
    resumeTime > 0 ? Math.floor(resumeTime) : null,
  );

  const pauseVideo = useCallback(() => {
    const video = videoRef.current;

    if (!video || video.paused) {
      return;
    }

    video.pause();
  }, []);

  const clearPersistedResumeTime = useCallback(() => {
    const storageKey = getVideoResumeStorageKey(mixId);

    fallbackResumeTimes.delete(storageKey);
    lastPersistedSecondRef.current = null;
    resumeTimeRef.current = 0;

    try {
      if (canUseBrowserStorage()) {
        window.localStorage.removeItem(storageKey);
      }
    } catch (error) {
      console.error("Failed to clear persisted video resume time:", error);
    }

    emitVideoResumeTimeChange();
  }, [mixId]);

  const persistResumeTime = useCallback(
    (
      currentTime: number,
      duration: number,
      options?: { updateState?: boolean },
    ) => {
      if (!canUseBrowserStorage()) {
        return;
      }

      const safeCurrentTime = Number.isFinite(currentTime)
        ? Math.max(0, Math.floor(currentTime))
        : 0;
      const shouldClear =
        !safeCurrentTime ||
        (Number.isFinite(duration) &&
          duration > 0 &&
          safeCurrentTime >= Math.max(0, Math.floor(duration) - 1));

      if (shouldClear) {
        clearPersistedResumeTime();
        return;
      }

      if (lastPersistedSecondRef.current === safeCurrentTime) {
        return;
      }

      const storageKey = getVideoResumeStorageKey(mixId);
      fallbackResumeTimes.set(storageKey, safeCurrentTime);
      lastPersistedSecondRef.current = safeCurrentTime;
      resumeTimeRef.current = safeCurrentTime;

      try {
        if (canUseBrowserStorage()) {
          window.localStorage.setItem(storageKey, String(safeCurrentTime));
        }
      } catch (error) {
        console.error("Failed to persist video resume time:", error);
      }

      if (options?.updateState) {
        emitVideoResumeTimeChange();
      }
    },
    [clearPersistedResumeTime, mixId],
  );

  useEffect(() => {
    resumeTimeRef.current = resumeTime;
    lastPersistedSecondRef.current =
      resumeTime > 0 ? Math.floor(resumeTime) : null;
  }, [resumeTime]);

  useEffect(() => {
    const video = videoRef.current;

    if (
      !video ||
      resumeTime <= 0 ||
      !video.paused ||
      video.currentTime > 0 ||
      video.readyState < HTMLMediaElement.HAVE_METADATA
    ) {
      return;
    }

    const maxResumeTime = Number.isFinite(video.duration)
      ? Math.max(0, video.duration - 1)
      : resumeTime;

    video.currentTime = Math.min(resumeTime, maxResumeTime);
  }, [resumeTime]);

  useEffect(() => {
    const handleAudioPlaybackStarted = () => {
      pauseVideo();
    };

    const handleVideoPlaybackStarted = (event: Event) => {
      const playbackEvent = event as CustomEvent<VideoPlaybackStartedDetail>;

      if (playbackEvent.detail?.sourceId !== sourceId) {
        pauseVideo();
      }
    };

    window.addEventListener(
      AUDIO_PLAYBACK_STARTED_EVENT,
      handleAudioPlaybackStarted,
    );
    window.addEventListener(
      VIDEO_PLAYBACK_STARTED_EVENT,
      handleVideoPlaybackStarted,
    );

    return () => {
      window.removeEventListener(
        AUDIO_PLAYBACK_STARTED_EVENT,
        handleAudioPlaybackStarted,
      );
      window.removeEventListener(
        VIDEO_PLAYBACK_STARTED_EVENT,
        handleVideoPlaybackStarted,
      );
    };
  }, [pauseVideo, sourceId]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    const handleLoadedMetadata = () => {
      const nextResumeTime = resumeTimeRef.current;

      if (nextResumeTime <= 0) {
        return;
      }

      const maxResumeTime = Number.isFinite(video.duration)
        ? Math.max(0, video.duration - 1)
        : nextResumeTime;

      video.currentTime = Math.min(nextResumeTime, maxResumeTime);
    };

    const handleTimeUpdate = () => {
      persistResumeTime(video.currentTime, video.duration);
    };

    const handlePause = () => {
      persistResumeTime(video.currentTime, video.duration, {
        updateState: true,
      });
    };

    const handleEnded = () => {
      clearPersistedResumeTime();
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
    };
  }, [clearPersistedResumeTime, persistResumeTime]);

  useEffect(() => {
    const persistCurrentVideoTime = () => {
      const video = videoRef.current;

      if (!video) {
        return;
      }

      persistResumeTime(video.currentTime, video.duration, {
        updateState: true,
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persistCurrentVideoTime();
      }
    };

    window.addEventListener("pagehide", persistCurrentVideoTime);
    window.addEventListener("beforeunload", persistCurrentVideoTime);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", persistCurrentVideoTime);
      window.removeEventListener("beforeunload", persistCurrentVideoTime);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [persistResumeTime]);

  const handlePlay = () => {
    const { pause, hidePlayerBar } = usePlayer.getState();

    pause();
    hidePlayerBar();
    window.dispatchEvent(
      new CustomEvent<VideoPlaybackStartedDetail>(
        VIDEO_PLAYBACK_STARTED_EVENT,
        {
          detail: { sourceId },
        },
      ),
    );
  };

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      preload="metadata"
      poster={poster ?? undefined}
      aria-label={title}
      onPlay={handlePlay}
      className="aspect-video w-full rounded-lg bg-black shadow-2xl"
    >
      <source src={`/api/stream/${mixId}`} />
    </video>
  );
}
