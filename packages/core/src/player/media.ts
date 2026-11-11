export type MediaErrorKind =
  | "aborted"
  | "network"
  | "decode"
  | "unsupported"
  | "unknown";

export type PlayErrorKind =
  | "aborted"
  | "not-allowed"
  | "not-supported"
  | "unknown";

export type MediaEvent =
  | { type: "loadstart" }
  | { type: "loadedmetadata"; currentTime: number; duration: number }
  | { type: "canplay" }
  | { type: "timeupdate"; currentTime: number }
  | { type: "waiting" }
  | { type: "playing" }
  | { type: "pause" }
  | { type: "ended" }
  | { type: "error"; kind: MediaErrorKind };

export type PlayOutcome = { ok: true } | { ok: false; kind: PlayErrorKind };

export interface CreateMediaOptions {
  sourceUrl: string;
  preload: "metadata" | "auto";
  startAt: number;
}

export interface MediaHandle<NativeMedia> {
  readonly native: NativeMedia;
  load: () => void;
  play: () => Promise<PlayOutcome>;
  pause: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (playbackRate: number) => void;
  release: () => void;
  isPaused: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  subscribe: (listener: (event: MediaEvent) => void) => () => void;
}

export interface MediaAdapter<NativeMedia> {
  create: (options: CreateMediaOptions) => MediaHandle<NativeMedia>;
}

export const getMediaErrorMessage = (kind: MediaErrorKind): string => {
  switch (kind) {
    case "aborted":
      return "Playback was interrupted.";
    case "network":
      return "This mix is temporarily unavailable. Please try again later.";
    case "decode":
      return "This mix could not be decoded on your device.";
    case "unsupported":
      return "Media playback not available at the moment. Please check back later.";
    default:
      return "This mix is temporarily unavailable. Please try again later.";
  }
};

export const getPlayErrorMessage = (
  kind: PlayErrorKind,
): string | null => {
  switch (kind) {
    case "aborted":
      return null;
    case "not-allowed":
      return "Playback was blocked by the browser. Try using the play button again.";
    case "not-supported":
      return "Media playback not available at the moment. Please check back later.";
    default:
      return "This mix is temporarily unavailable. Please try again later.";
  }
};
