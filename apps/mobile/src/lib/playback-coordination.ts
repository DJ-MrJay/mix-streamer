type PlaybackListener = () => void;

const audioPlaybackStartedListeners = new Set<PlaybackListener>();

export const onAudioPlaybackStarted = (listener: PlaybackListener) => {
  audioPlaybackStartedListeners.add(listener);

  return () => {
    audioPlaybackStartedListeners.delete(listener);
  };
};

export const notifyAudioPlaybackStarted = () => {
  for (const listener of audioPlaybackStartedListeners) {
    listener();
  }
};
