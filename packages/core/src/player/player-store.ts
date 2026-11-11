import { createStore, type StoreApi } from "zustand/vanilla";

import type { MixGenre, MixMediaType } from "../types/mix";
import {
  getMediaErrorMessage,
  getPlayErrorMessage,
  type CreateMediaOptions,
  type MediaAdapter,
  type MediaEvent,
  type MediaHandle,
  type PlayOutcome,
} from "./media";
import type { KeyValueStorage } from "./storage";

// Platforms differ in which lib declares console; @mix/core compiles without DOM or Node types.
declare const console: { error: (...args: unknown[]) => void };

const PLAYER_SESSION_STORAGE_KEY = "mix-streamer-player-session";
const AUDIO_RESUME_STORAGE_PREFIX = "mix-streamer-audio-resume:";
const PERSIST_INTERVAL_MS = 1500;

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

export interface SetTrackOptions {
  autoplay?: boolean;
  startAt?: number;
}

type PersistedPlayerSession = {
  track: PlayerTrack;
  currentTime: number;
};

export interface PlayerState<NativeMedia> {
  currentTrack: PlayerTrack | null;
  media: MediaHandle<NativeMedia> | null;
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
  flushPersistence: () => void;
}

export type PlayerStore<NativeMedia> = StoreApi<PlayerState<NativeMedia>>;

export interface PlayerStoreOptions<NativeMedia> {
  mediaAdapter: MediaAdapter<NativeMedia>;
  storage?: KeyValueStorage | null;
  getSourceUrl?: (track: PlayerTrack) => string;
  onPlaybackStarted?: () => void;
}

const defaultGetSourceUrl = (track: PlayerTrack) => `/api/stream/${track.id}`;

export const createPlayerStore = <NativeMedia>(
  options: PlayerStoreOptions<NativeMedia>,
): PlayerStore<NativeMedia> => {
  const {
    mediaAdapter,
    storage = null,
    getSourceUrl = defaultGetSourceUrl,
    onPlaybackStarted,
  } = options;

  return createStore<PlayerState<NativeMedia>>()((set, get) => {
    let detachMediaListeners: (() => void) | null = null;
    let lastPersistedSessionSnapshot: string | null = null;
    let lastPersistedAt = 0;
    const fallbackAudioResumeTimes = new Map<string, number>();

    const getAudioResumeKey = (trackId: string) =>
      `${AUDIO_RESUME_STORAGE_PREFIX}${trackId}`;

    const readAudioResumeTime = (trackId: string) => {
      if (!storage) {
        return fallbackAudioResumeTimes.get(trackId) ?? 0;
      }

      try {
        const value = Number(storage.getItem(getAudioResumeKey(trackId)));
        return Number.isFinite(value) && value > 0 ? value : 0;
      } catch (error) {
        console.error("Failed to read persisted audio resume time:", error);
        return fallbackAudioResumeTimes.get(trackId) ?? 0;
      }
    };

    const clearAudioResumeTime = (trackId: string) => {
      fallbackAudioResumeTimes.delete(trackId);

      if (!storage) {
        return;
      }

      try {
        storage.removeItem(getAudioResumeKey(trackId));
      } catch (error) {
        console.error("Failed to clear persisted audio resume time:", error);
      }
    };

    const readPersistedPlayerSession = (): PersistedPlayerSession | null => {
      if (!storage) {
        return null;
      }

      try {
        const rawValue = storage.getItem(PLAYER_SESSION_STORAGE_KEY);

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
      if (!storage) {
        return;
      }

      try {
        storage.removeItem(PLAYER_SESSION_STORAGE_KEY);
        lastPersistedSessionSnapshot = null;
        lastPersistedAt = 0;
      } catch (error) {
        console.error("Failed to clear persisted player session:", error);
      }
    };

    const persistPlayerSession = (force = false) => {
      if (!storage) {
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
        storage.setItem(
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

        storage.setItem(PLAYER_SESSION_STORAGE_KEY, serializedSession);
        lastPersistedSessionSnapshot = serializedSession;
        lastPersistedAt = Date.now();
      } catch (error) {
        console.error("Failed to persist player session:", error);
      }
    };

    const isActiveMedia = (media: MediaHandle<NativeMedia>) =>
      get().media === media;

    const syncState = (
      media: MediaHandle<NativeMedia>,
      state: Partial<PlayerState<NativeMedia>>,
    ) => {
      if (!isActiveMedia(media)) {
        return;
      }

      set(state);
      persistPlayerSession();
    };

    const applyInitialTime = (
      media: MediaHandle<NativeMedia>,
      initialTime: number,
      duration: number,
      currentTime: number,
    ) => {
      if (initialTime > 0) {
        const maxInitialTime = Number.isFinite(duration)
          ? Math.max(0, duration - 1)
          : initialTime;
        const appliedTime = Math.min(initialTime, maxInitialTime);

        media.seek(appliedTime);
        syncState(media, {
          currentTime: appliedTime,
          duration: Number.isFinite(duration) ? duration : 0,
        });
        return;
      }

      syncState(media, {
        currentTime: Number.isFinite(currentTime) ? currentTime : 0,
        duration: Number.isFinite(duration) ? duration : 0,
      });
    };

    const handleMediaEvent = (
      media: MediaHandle<NativeMedia>,
      trackId: string,
      initialTime: number,
      event: MediaEvent,
    ) => {
      switch (event.type) {
        case "loadstart":
          syncState(media, { isLoading: true, error: null });
          break;
        case "loadedmetadata":
          applyInitialTime(
            media,
            initialTime,
            event.duration,
            event.currentTime,
          );
          break;
        case "canplay":
          syncState(media, { isLoading: false });
          break;
        case "timeupdate":
          syncState(media, { currentTime: event.currentTime });
          break;
        case "waiting":
          syncState(media, { isLoading: true });
          break;
        case "playing":
          syncState(media, {
            isLoading: false,
            isPlaying: true,
            error: null,
          });
          break;
        case "pause":
          syncState(media, { isLoading: false, isPlaying: false });
          persistPlayerSession(true);
          break;
        case "ended":
          syncState(media, {
            currentTime: 0,
            isLoading: false,
            isPlaying: false,
          });
          clearAudioResumeTime(trackId);
          clearPersistedPlayerSession();
          break;
        case "error":
          syncState(media, {
            error: getMediaErrorMessage(event.kind),
            isLoading: false,
            isPlaying: false,
          });
          break;
      }
    };

    const createMedia = (
      track: PlayerTrack,
      resumeTime = 0,
      startAt?: number,
      preload: CreateMediaOptions["preload"] = "metadata",
    ) => {
      const media = mediaAdapter.create({
        sourceUrl: getSourceUrl(track),
        preload,
        startAt: startAt ?? resumeTime,
      });

      detachMediaListeners = media.subscribe((event) =>
        handleMediaEvent(media, track.id, startAt ?? resumeTime, event),
      );

      return media;
    };

    const releaseMedia = (media: MediaHandle<NativeMedia> | null) => {
      if (detachMediaListeners) {
        detachMediaListeners();
        detachMediaListeners = null;
      }

      if (!media) {
        return;
      }

      media.release();
    };

    const announceAudioPlaybackStarted = () => {
      onPlaybackStarted?.();
    };

    const playMedia = async (media: MediaHandle<NativeMedia>) => {
      if (!isActiveMedia(media)) {
        return;
      }

      if (!media.isPaused()) {
        announceAudioPlaybackStarted();

        set({
          error: null,
          isLoading: false,
          isPlaying: true,
          isPlayerBarVisible: true,
        });
        return;
      }

      const mediaDuration = media.getDuration();

      if (
        Number.isFinite(mediaDuration) &&
        media.getCurrentTime() >= mediaDuration
      ) {
        media.seek(0);
      }

      set({ error: null, isLoading: true });
      announceAudioPlaybackStarted();

      let outcome: PlayOutcome;

      try {
        outcome = await media.play();
      } catch {
        outcome = { ok: false, kind: "unknown" };
      }

      if (!isActiveMedia(media)) {
        return;
      }

      if (outcome.ok) {
        set({
          error: null,
          isLoading: false,
          isPlaying: true,
          isPlayerBarVisible: true,
        });
        persistPlayerSession();
        return;
      }

      set({
        error: getPlayErrorMessage(outcome.kind),
        isLoading: false,
        isPlaying: false,
        isPlayerBarVisible: true,
      });
      persistPlayerSession();
    };

    const persistedPlayerSession = readPersistedPlayerSession();
    const restoredMedia = persistedPlayerSession
      ? createMedia(
          persistedPlayerSession.track,
          persistedPlayerSession.currentTime,
        )
      : null;

    if (restoredMedia) {
      restoredMedia.load();
    }

    return {
      currentTrack: persistedPlayerSession?.track ?? null,
      media: restoredMedia,
      isPlayerBarVisible: false,
      isPlaying: false,
      currentTime: persistedPlayerSession?.currentTime ?? 0,
      duration: 0,
      isLoading: Boolean(restoredMedia),
      error: null,

      setTrack: async (track, trackOptions) => {
        const autoplay = trackOptions?.autoplay ?? false;
        const startAt = trackOptions?.startAt;
        const { media: currentMedia, currentTrack } = get();

        if (currentMedia && currentTrack?.id === track.id) {
          set({ currentTrack: track, error: null });

          if (startAt != null) {
            get().seek(startAt);
          }

          persistPlayerSession();

          if (autoplay) {
            await playMedia(currentMedia);
          }

          return;
        }

        releaseMedia(currentMedia);

        const media = createMedia(
          track,
          readAudioResumeTime(track.id),
          startAt,
          autoplay ? "auto" : "metadata",
        );

        set({
          currentTrack: track,
          media,
          isPlayerBarVisible: true,
          currentTime: 0,
          duration: 0,
          isLoading: true,
          isPlaying: false,
          error: null,
        });
        persistPlayerSession();

        if (autoplay) {
          await playMedia(media);
          return;
        }

        media.load();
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
        const { media, currentTrack } = get();

        if (!media || !currentTrack) {
          return;
        }

        await playMedia(media);
      },

      pause: () => {
        const { media } = get();

        if (!media) {
          return;
        }

        media.pause();
        set({ isLoading: false, isPlaying: false });
        persistPlayerSession();
      },

      stop: () => {
        const { media, currentTrack } = get();

        releaseMedia(media);
        if (currentTrack) {
          clearAudioResumeTime(currentTrack.id);
        }
        clearPersistedPlayerSession();
        set({
          currentTrack: null,
          media: null,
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
        const { media } = get();

        if (!media || Number.isNaN(time) || time < 0) {
          return;
        }

        const mediaDuration = media.getDuration();
        const maxTime = Number.isFinite(mediaDuration) ? mediaDuration : time;
        const nextTime = Math.min(time, maxTime);

        media.seek(nextTime);
        set({ currentTime: nextTime });
        persistPlayerSession();
      },

      setAudioVolume: (volume) => {
        const { media } = get();

        if (!media) {
          return;
        }

        media.setVolume(volume);
      },

      setAudioPlaybackRate: (playbackRate) => {
        const { media } = get();

        if (!media) {
          return;
        }

        media.setPlaybackRate(playbackRate);
      },

      hidePlayerBar: () => {
        if (get().isPlaying) {
          return;
        }

        set({ isPlayerBarVisible: false });
      },

      flushPersistence: () => {
        persistPlayerSession(true);
      },
    };
  });
};
