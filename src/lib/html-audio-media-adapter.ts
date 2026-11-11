import type {
  MediaAdapter,
  MediaErrorKind,
  MediaEvent,
  PlayErrorKind,
  PlayOutcome,
} from "@mix/core";

const getMediaErrorKind = (error: MediaError | null): MediaErrorKind => {
  if (!error) {
    return "unknown";
  }

  switch (error.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return "aborted";
    case MediaError.MEDIA_ERR_NETWORK:
      return "network";
    case MediaError.MEDIA_ERR_DECODE:
      return "decode";
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return "unsupported";
    default:
      return "unknown";
  }
};

const getPlayErrorKind = (error: unknown): PlayErrorKind => {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "AbortError":
        return "aborted";
      case "NotAllowedError":
        return "not-allowed";
      case "NotSupportedError":
        return "not-supported";
    }
  }

  return "unknown";
};

export const createHtmlAudioMediaAdapter = (): MediaAdapter<HTMLAudioElement> => ({
  create: ({ sourceUrl, preload }) => {
    const audio = new Audio(sourceUrl);
    audio.preload = preload;

    const listeners = new Set<(event: MediaEvent) => void>();
    const emit = (event: MediaEvent) => {
      for (const listener of listeners) {
        listener(event);
      }
    };

    const handleLoadStart = () => emit({ type: "loadstart" });
    const handleLoadedMetadata = () =>
      emit({
        type: "loadedmetadata",
        currentTime: audio.currentTime,
        duration: audio.duration,
      });
    const handleCanPlay = () => emit({ type: "canplay" });
    const handleTimeUpdate = () =>
      emit({ type: "timeupdate", currentTime: audio.currentTime });
    const handleWaiting = () => emit({ type: "waiting" });
    const handlePlaying = () => emit({ type: "playing" });
    const handlePause = () => emit({ type: "pause" });
    const handleEnded = () => emit({ type: "ended" });
    const handleError = () =>
      emit({ type: "error", kind: getMediaErrorKind(audio.error) });

    audio.addEventListener("loadstart", handleLoadStart);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return {
      native: audio,
      load: () => audio.load(),
      play: async (): Promise<PlayOutcome> => {
        try {
          await audio.play();
          return { ok: true };
        } catch (error) {
          return { ok: false, kind: getPlayErrorKind(error) };
        }
      },
      pause: () => audio.pause(),
      seek: (seconds) => {
        audio.currentTime = seconds;
      },
      setVolume: (volume) => {
        audio.volume = volume;
      },
      setPlaybackRate: (playbackRate) => {
        audio.playbackRate = playbackRate;
      },
      release: () => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        audio.removeEventListener("loadstart", handleLoadStart);
        audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
        audio.removeEventListener("canplay", handleCanPlay);
        audio.removeEventListener("timeupdate", handleTimeUpdate);
        audio.removeEventListener("waiting", handleWaiting);
        audio.removeEventListener("playing", handlePlaying);
        audio.removeEventListener("pause", handlePause);
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("error", handleError);
        listeners.clear();
      },
      isPaused: () => audio.paused,
      getCurrentTime: () => audio.currentTime,
      getDuration: () => audio.duration,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
    };
  },
});
