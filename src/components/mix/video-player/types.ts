import type { RefObject } from "react";

export type VideoQuality = "auto" | number;

export type QualityLevel = {
  index: number;
  height: number;
  width: number;
  bitrate: number;
  label: string;
};

export type VideoPlayerState = {
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  isMuted: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  isPiP: boolean;
  error: Error | null;
  playbackRate: number;
};

export type VideoPlayerProps = {
  src: string;
  poster?: string | null;
  title: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  preload?: "none" | "metadata" | "auto";
  className?: string;
  castAppId?: string;
  resumeTime?: number;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (time: number) => void;
  onError?: (error: Error) => void;
  onRetry?: () => void;
  onResumeTimeChange?: (time: number, duration: number) => void;
  onClearResumeTime?: () => void;
};

export type VideoElementRef = RefObject<HTMLVideoElement | null>;