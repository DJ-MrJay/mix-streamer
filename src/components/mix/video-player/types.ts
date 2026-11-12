export type VideoPlayerState = {
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  isMuted: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  isPiP: boolean;
  playbackRate: number;
};

export type VideoPlayerProps = {
  src: string;
  mediaId?: string;
  poster?: string | null;
  title: string;
  loop?: boolean;
  className?: string;
  resumeTime?: number;
  autoPlay?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (time: number) => void;
  onError?: (error: Error) => void;
  onRetry?: () => void;
  onResumeTimeChange?: (time: number, duration: number) => void;
  onClearResumeTime?: () => void;
  isSurfaceVisible?: boolean;
};
