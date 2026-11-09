import { create } from "zustand";

import { AUDIO_PLAYBACK_STARTED_EVENT } from "@/lib/playback-coordination";
import type { MixGenre, MixMediaType } from "@/types/mix";

const PLAYER_SESSION_STORAGE_KEY = "mix-streamer-player-session";
const AUDIO_RESUME_STORAGE_PREFIX = "mix-streamer-audio-resume:";
const PERSIST_INTERVAL_MS = 1500;
const fallbackAudioResumeTimes = new Map<string, number>();

export interface PlayerTrack {
  id: string;
  title: string;
  drive_file_id: string;
  slug?: string | null;
  media_type?: MixMediaType | null;
  cover_image_url?: string;
  artist?: string | null;
  album?: string | null;
  genre?: MixGenre | null;
  year?: number | null;
}

interface SetTrackOptions {
  autoplay?: boolean;
  startAt?: number;
}

type PersistedPlayerSession = {
  track: PlayerTrack;
  currentTime: number;
};

interface PlayerState {
  currentTrack: PlayerTrack | null;
  audio: HTMLAudioElement | null;
  isPlayerBarVisible: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLoading: boolean;
  error: string | null;

  setTrack: (track: PlayerTrack, options?: SetTrackOptions) => Promise<void>;
  playFromTrack: (
    track: PlayerTrack,
    startTimeSeconds: number,
  ) => Promise<void>;
  toggle: () => Promise<void>;
  seek: (time: number) => void;
  setAudioVolume: (volume: number) => void;
  setAudioPlaybackRate: (playbackRate: number) => void;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  hidePlayerBar: () => void;
}

export const usePlayer = create<PlayerState>((set, get) => {
  let audioCleanup: (() => void) | null = null;
  let lifecycleListenersAttached = false;
  let lastPersistedSessionSnapshot: string | null = null;
  let lastPersistedAt = 0;

  const canUseBrowserStorage = () =>
    typeof window !== "undefined" && typeof window.localStorage !== "undefined";

  const getAudioResumeKey = (trackId: string) =>
    `${AUDIO_RESUME_STORAGE_PREFIX}${trackId}`;

  const readAudioResumeTime = (trackId: string) => {
    if (!canUseBrowserStorage()) {
      return fallbackAudioResumeTimes.get(trackId) ?? 0;
    }

    try {
      const value = Number(
        window.localStorage.getItem(getAudioResumeKey(trackId)),
      );
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch (error) {
      console.error("Failed to read persisted audio resume time:", error);
      return fallbackAudioResumeTimes.get(trackId) ?? 0;
    }
  };

  const clearAudioResumeTime = (trackId: string) => {
    fallbackAudioResumeTimes.delete(trackId);

    if (!canUseBrowserStorage()) {
      return;
    }

    try {
      window.localStorage.removeItem(getAudioResumeKey(trackId));
    } catch (error) {
      console.error("Failed to clear persisted audio resume time:", error);
    }
  };

  const readPersistedPlayerSession = (): PersistedPlayerSession | null => {
    if (!canUseBrowserStorage()) {
      return null;
    }

    try {
      const rawValue = window.localStorage.getItem(PLAYER_SESSION_STORAGE_KEY);

      if (!rawValue) {
        return null;
      }

      const parsedValue = JSON.parse(
        rawValue,
      ) as Partial<PersistedPlayerSession>;

      if (
        !parsedValue ||
        typeof parsedValue !== "object" ||
        !parsedValue.track ||
        typeof parsedValue.track !== "object" ||
        typeof parsedValue.track.id !== "string" ||
        typeof parsedValue.track.title !== "string" ||
        typeof parsedValue.track.drive_file_id !== "string"
      ) {
        return null;
      }

      return {
        track: parsedValue.track as PlayerTrack,
        currentTime:
          typeof parsedValue.currentTime === "number" &&
          Number.isFinite(parsedValue.currentTime) &&
          parsedValue.currentTime > 0
            ? parsedValue.currentTime
            : 0,
      };
    } catch (error) {
      console.error("Failed to read persisted player session:", error);
      return null;
    }
  };

  const clearPersistedPlayerSession = () => {
    if (!canUseBrowserStorage()) {
      return;
    }

    try {
      window.localStorage.removeItem(PLAYER_SESSION_STORAGE_KEY);
      lastPersistedSessionSnapshot = null;
      lastPersistedAt = 0;
    } catch (error) {
      console.error("Failed to clear persisted player session:", error);
    }
  };

  const persistPlayerSession = (force = false) => {
    if (!canUseBrowserStorage()) {
      return;
    }

    if (!force && Date.now() - lastPersistedAt < PERSIST_INTERVAL_MS) {
      return;
    }

    const { currentTrack, currentTime, duration } = get();

    if (!currentTrack) {
      clearPersistedPlayerSession();
      return;
    }

    const safeCurrentTime = Number.isFinite(currentTime)
      ? Math.max(0, Math.floor(currentTime))
      : 0;

    if (
      Number.isFinite(duration) &&
      duration > 0 &&
      safeCurrentTime >= duration
    ) {
      clearAudioResumeTime(currentTrack.id);
      clearPersistedPlayerSession();
      return;
    }

    fallbackAudioResumeTimes.set(currentTrack.id, safeCurrentTime);
    try {
      window.localStorage.setItem(
        getAudioResumeKey(currentTrack.id),
        String(safeCurrentTime),
      );
      const serializedSession = JSON.stringify({
        track: currentTrack,
        currentTime: safeCurrentTime,
      } satisfies PersistedPlayerSession);

      if (serializedSession === lastPersistedSessionSnapshot) {
        return;
      }

      window.localStorage.setItem(
        PLAYER_SESSION_STORAGE_KEY,
        serializedSession,
      );
      lastPersistedSessionSnapshot = serializedSession;
      lastPersistedAt = Date.now();
    } catch (error) {
      console.error("Failed to persist player session:", error);
    }
  };

  const attachLifecycleListeners = () => {
    if (lifecycleListenersAttached || typeof window === "undefined") {
      return;
    }

    const persistOnHidden = () => {
      persistPlayerSession(true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persistPlayerSession(true);
      }
    };

    window.addEventListener("pagehide", persistOnHidden);
    window.addEventListener("beforeunload", persistOnHidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    lifecycleListenersAttached = true;
  };

  const isActiveAudio = (audio: HTMLAudioElement) => get().audio === audio;

  const getMediaErrorMessage = (audio: HTMLAudioElement) => {
    const mediaError = audio.error;

    if (!mediaError) {
      return "This mix is temporarily unavailable. Please try again later.";
    }

    switch (mediaError.code) {
      case MediaError.MEDIA_ERR_ABORTED:
        return "Playback was interrupted.";
      case MediaError.MEDIA_ERR_NETWORK:
        return "This mix is temporarily unavailable. Please try again later.";
      case MediaError.MEDIA_ERR_DECODE:
        return "This mix could not be decoded on your device.";
      case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
        return "Media playback not available at the moment. Please check back later.";
      default:
        return "This mix is temporarily unavailable. Please try again later.";
    }
  };

  const getPlayErrorMessage = (error: unknown) => {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }

    if (error instanceof DOMException && error.name === "NotAllowedError") {
      return "Playback was blocked by the browser. Try using the play button again.";
    }

    if (error instanceof DOMException && error.name === "NotSupportedError") {
      return "Media playback not available at the moment. Please check back later.";
    }

    return "This mix is temporarily unavailable. Please try again later.";
  };

  const releaseAudio = (audio: HTMLAudioElement | null) => {
    if (audioCleanup) {
      audioCleanup();
      audioCleanup = null;
    }

    if (!audio) {
      return;
    }

    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  const attachAudioListeners = (
    audio: HTMLAudioElement,
    audioTrackId: string,
    resumeTime = 0,
    startAt?: number,
  ) => {
    const syncState = (state: Partial<PlayerState>) => {
      if (!isActiveAudio(audio)) {
        return;
      }

      set(state);
      persistPlayerSession();
    };

    const onLoadStart = () => {
      syncState({ isLoading: true, error: null });
    };

    const onLoadedMetadata = () => {
      const initialTime = startAt ?? resumeTime;

      if (initialTime > 0) {
        const maxInitialTime = Number.isFinite(audio.duration)
          ? Math.max(0, audio.duration - 1)
          : initialTime;

        audio.currentTime = Math.min(initialTime, maxInitialTime);
      }

      syncState({
        currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };

    const onCanPlay = () => {
      syncState({ isLoading: false });
    };

    const onTimeUpdate = () => {
      syncState({ currentTime: audio.currentTime });
    };

    const onWaiting = () => {
      syncState({ isLoading: true });
    };

    const onPlaying = () => {
      syncState({ isLoading: false, isPlaying: true, error: null });
    };

    const onPause = () => {
      syncState({ isLoading: false, isPlaying: false });
      persistPlayerSession(true);
    };

    const onEnded = () => {
      syncState({ currentTime: 0, isLoading: false, isPlaying: false });
      clearAudioResumeTime(audioTrackId);
      clearPersistedPlayerSession();
    };

    const onError = () => {
      syncState({
        error: getMediaErrorMessage(audio),
        isLoading: false,
        isPlaying: false,
      });
    };

    audio.addEventListener("loadstart", onLoadStart);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("loadstart", onLoadStart);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  };

  const createAudio = (
    track: PlayerTrack,
    resumeTime = 0,
    startAt?: number,
  ) => {
    const audio = new Audio(`/api/stream/${track.id}`);
    audio.preload = "metadata";
    audioCleanup = attachAudioListeners(audio, track.id, resumeTime, startAt);
    return audio;
  };

  const announceAudioPlaybackStarted = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(AUDIO_PLAYBACK_STARTED_EVENT));
    }
  };

  const playAudio = async (audio: HTMLAudioElement) => {
    if (!isActiveAudio(audio)) {
      return;
    }

    if (!audio.paused) {
      announceAudioPlaybackStarted();

      set({
        error: null,
        isLoading: false,
        isPlaying: true,
        isPlayerBarVisible: true,
      });
      return;
    }

    if (
      Number.isFinite(audio.duration) &&
      audio.currentTime >= audio.duration
    ) {
      audio.currentTime = 0;
    }

    set({ error: null, isLoading: true });
    announceAudioPlaybackStarted();

    try {
      await audio.play();

      if (isActiveAudio(audio)) {
        set({
          error: null,
          isLoading: false,
          isPlaying: true,
          isPlayerBarVisible: true,
        });
        persistPlayerSession();
      }
    } catch (error) {
      if (!isActiveAudio(audio)) {
        return;
      }

      const errorMessage = getPlayErrorMessage(error);

      set({
        error: errorMessage,
        isLoading: false,
        isPlaying: false,
        isPlayerBarVisible: true,
      });
      persistPlayerSession();
    }
  };

  attachLifecycleListeners();

  const persistedPlayerSession = readPersistedPlayerSession();
  const restoredAudio = persistedPlayerSession
    ? createAudio(
        persistedPlayerSession.track,
        persistedPlayerSession.currentTime,
      )
    : null;

  if (restoredAudio) {
    restoredAudio.load();
  }

  return {
    currentTrack: persistedPlayerSession?.track ?? null,
    audio: restoredAudio,
    isPlayerBarVisible: false,
    isPlaying: false,
    currentTime: persistedPlayerSession?.currentTime ?? 0,
    duration: 0,
    isLoading: Boolean(restoredAudio),
    error: null,

    setTrack: async (track, options) => {
      const autoplay = options?.autoplay ?? false;
      const startAt = options?.startAt;
      const { audio: currentAudio, currentTrack } = get();

      if (currentAudio && currentTrack?.id === track.id) {
        set({ currentTrack: track, error: null });

        if (startAt != null) {
          get().seek(startAt);
        }

        persistPlayerSession();

        if (autoplay) {
          await playAudio(currentAudio);
        }

        return;
      }

      releaseAudio(currentAudio);

      const audio = createAudio(track, readAudioResumeTime(track.id), startAt);
      audio.preload = autoplay ? "auto" : "metadata";

      set({
        currentTrack: track,
        audio,
        isPlayerBarVisible: true,
        currentTime: 0,
        duration: 0,
        isLoading: true,
        isPlaying: false,
        error: null,
      });
      persistPlayerSession();

      if (autoplay) {
        await playAudio(audio);
        return;
      }

      audio.load();
    },

    playFromTrack: async (track, startTimeSeconds) => {
      if (!Number.isFinite(startTimeSeconds) || startTimeSeconds < 0) {
        return;
      }

      const { currentTrack, isPlaying, seek, play, setTrack } = get();

      if (currentTrack?.id === track.id) {
        seek(startTimeSeconds);

        if (!isPlaying) {
          await play();
        }

        return;
      }

      await setTrack(track, { autoplay: true, startAt: startTimeSeconds });
    },

    play: async () => {
      const { audio, currentTrack } = get();

      if (!audio || !currentTrack) {
        return;
      }

      await playAudio(audio);
    },

    pause: () => {
      const { audio } = get();

      if (!audio) {
        return;
      }

      audio.pause();
      set({ isLoading: false, isPlaying: false });
      persistPlayerSession();
    },

    stop: () => {
      const { audio, currentTrack } = get();

      releaseAudio(audio);
      if (currentTrack) {
        clearAudioResumeTime(currentTrack.id);
      }
      clearPersistedPlayerSession();
      set({
        currentTrack: null,
        audio: null,
        isPlayerBarVisible: false,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        isLoading: false,
        error: null,
      });
    },

    toggle: async () => {
      const { isPlaying, pause, play } = get();

      if (isPlaying) {
        pause();
        return;
      }

      await play();
    },

    seek: (time) => {
      const { audio } = get();

      if (!audio || Number.isNaN(time) || time < 0) {
        return;
      }

      const maxTime = Number.isFinite(audio.duration) ? audio.duration : time;
      const nextTime = Math.min(time, maxTime);

      audio.currentTime = nextTime;
      set({ currentTime: nextTime });
      persistPlayerSession();
    },

    setAudioVolume: (volume) => {
      const { audio } = get();

      if (!audio) {
        return;
      }

      audio.volume = volume;
    },

    setAudioPlaybackRate: (playbackRate) => {
      const { audio } = get();

      if (!audio) {
        return;
      }

      audio.playbackRate = playbackRate;
    },

    hidePlayerBar: () => {
      if (get().isPlaying) {
        return;
      }

      set({ isPlayerBarVisible: false });
    },
  };
});
