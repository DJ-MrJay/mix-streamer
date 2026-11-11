import { createAudioPlayer, type AudioPlayer, type AudioStatus } from "expo-audio";
import { Platform } from "react-native";

import type {
  MediaAdapter,
  MediaErrorKind,
  MediaEvent,
  PlayOutcome,
} from "@mix/core";

const STATUS_UPDATE_INTERVAL_MS = 500;
const WEB_END_CHECK_INTERVAL_MS = 1000;

const getMediaErrorKind = (message: string): MediaErrorKind => {
  const normalized = message.toLowerCase();

  if (normalized.includes("abort") || normalized.includes("interrupt")) {
    return "aborted";
  }

  if (
    normalized.includes("network") ||
    normalized.includes("connection") ||
    normalized.includes("http") ||
    normalized.includes("timed out")
  ) {
    return "network";
  }

  if (normalized.includes("decode") || normalized.includes("format")) {
    return "decode";
  }

  if (
    normalized.includes("support") ||
    normalized.includes("not found") ||
    normalized.includes("unavailable")
  ) {
    return "unsupported";
  }

  return "unknown";
};

export const createExpoAudioMediaAdapter = (): MediaAdapter<AudioPlayer> => ({
  create: ({ sourceUrl }) => {
    const player = createAudioPlayer(sourceUrl, {
      updateInterval: STATUS_UPDATE_INTERVAL_MS,
    });

    const listeners = new Set<(event: MediaEvent) => void>();
    const emit = (event: MediaEvent) => {
      for (const listener of listeners) {
        listener(event);
      }
    };

    let loadstartEmitted = false;
    let metadataEmitted = false;
    let canPlayEmitted = false;
    let wasBuffering = false;
    let wasPlaying = false;
    let lastTime = 0;
    let endedEmitted = false;
    let released = false;
    let webEndCheck: ReturnType<typeof setInterval> | null = null;

    const clearWebEndCheck = () => {
      if (webEndCheck) {
        clearInterval(webEndCheck);
        webEndCheck = null;
      }
    };

    const handleStatus = (status: AudioStatus) => {
      if (released) {
        return;
      }

      if (status.error) {
        emit({ type: "error", kind: getMediaErrorKind(status.error) });
        return;
      }

      if (!loadstartEmitted) {
        loadstartEmitted = true;
        emit({ type: "loadstart" });
      }

      const duration = Number.isFinite(status.duration) ? status.duration : 0;

      // Web reports `isLoaded` before the duration is known, so wait for a
      // real duration before announcing metadata.
      if (status.isLoaded && duration > 0 && !metadataEmitted) {
        metadataEmitted = true;
        emit({
          type: "loadedmetadata",
          currentTime: Number.isFinite(status.currentTime)
            ? status.currentTime
            : 0,
          duration,
        });
      }

      if (metadataEmitted && duration > 0 && !canPlayEmitted) {
        canPlayEmitted = true;
        emit({ type: "canplay" });
      }

      if (metadataEmitted && status.currentTime !== lastTime) {
        lastTime = status.currentTime;
        emit({ type: "timeupdate", currentTime: status.currentTime });
      }

      if (status.isBuffering !== wasBuffering) {
        wasBuffering = status.isBuffering;

        if (status.isBuffering) {
          emit({ type: "waiting" });
        }
      }

      if (status.playing !== wasPlaying) {
        wasPlaying = status.playing;

        if (status.playing) {
          endedEmitted = false;
          emit({ type: "playing" });
        } else if (!status.didJustFinish) {
          emit({ type: "pause" });
        }
      }

      if (status.didJustFinish && !endedEmitted) {
        endedEmitted = true;
        wasPlaying = false;
        emit({ type: "ended" });
      }
    };

    const subscription = player.addListener(
      "playbackStatusUpdate",
      handleStatus,
    );

    // expo-audio's web player does not emit a status update when playback
    // reaches the end, so poll the media element for its final state.
    if (Platform.OS === "web") {
      webEndCheck = setInterval(() => {
        if (released || !wasPlaying) {
          return;
        }

        if (player.currentStatus.didJustFinish) {
          wasPlaying = false;
          endedEmitted = true;
          clearWebEndCheck();
          emit({ type: "ended" });
        }
      }, WEB_END_CHECK_INTERVAL_MS);
    }

    return {
      native: player,
      load: () => {
        // expo-audio starts loading when the player is created; the first
        // status update emits `loadstart`.
      },
      play: async (): Promise<PlayOutcome> => {
        try {
          player.play();
          return { ok: true };
        } catch {
          return { ok: false, kind: "unknown" };
        }
      },
      pause: () => {
        player.pause();
      },
      seek: (seconds) => {
        void player.seekTo(seconds);
      },
      setVolume: (volume) => {
        player.volume = Math.min(1, Math.max(0, volume));
      },
      setPlaybackRate: (playbackRate) => {
        player.setPlaybackRate(playbackRate);
      },
      release: () => {
        released = true;
        clearWebEndCheck();
        subscription.remove();
        listeners.clear();
        player.remove();
      },
      isPaused: () => player.paused,
      getCurrentTime: () =>
        Number.isFinite(player.currentTime) ? player.currentTime : 0,
      getDuration: () =>
        Number.isFinite(player.duration) ? player.duration : 0,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
    };
  },
});
