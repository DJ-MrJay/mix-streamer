export type VideoPlaybackSnapshot = {
  mediaId: string;
  currentTime: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isMuted: boolean;
};

let snapshot: VideoPlaybackSnapshot | null = null;
const listeners = new Set<() => void>();

export const getVideoPlaybackSnapshot = () => snapshot;

export const subscribeVideoPlayback = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

// Playback ticks are noisy (progress, volume and duration events all sync), so
// only publish state the tracklist can actually act on: playback/buffering/
// muted changes and a whole-second change in position.
export const publishVideoPlayback = (next: VideoPlaybackSnapshot) => {
  const current = snapshot;

  if (
    current &&
    current.mediaId === next.mediaId &&
    current.isPlaying === next.isPlaying &&
    current.isBuffering === next.isBuffering &&
    current.isMuted === next.isMuted &&
    Math.floor(current.currentTime) === Math.floor(next.currentTime)
  ) {
    return;
  }

  snapshot = next;
  listeners.forEach((listener) => listener());
};
