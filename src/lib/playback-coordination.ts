export const AUDIO_PLAYBACK_STARTED_EVENT =
  "mix-streamer:audio-playback-started";

export const VIDEO_PLAYBACK_STARTED_EVENT =
  "mix-streamer:video-playback-started";

export const VIDEO_PIP_BEFORE_NAVIGATION_EVENT =
  "mix-streamer:video-pip-before-navigation";

export const VIDEO_PIP_STATE_CHANGED_EVENT =
  "mix-streamer:video-pip-state-changed";

export const VIDEO_PIP_REQUEST_FAILED_EVENT =
  "mix-streamer:video-pip-request-failed";

export const VIDEO_SEEK_REQUEST_EVENT = "mix-streamer:video-seek-request";

export type VideoPlaybackStartedDetail = {
  sourceId: string;
};

export type VideoSeekRequestDetail = {
  seconds: number;
};

export type VideoPictureInPictureChangedDetail = {
  sourceId: string;
  isPiP: boolean;
};
