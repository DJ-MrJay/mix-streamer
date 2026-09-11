import { useCallback, useEffect, useRef, useState } from "react";

import type { VideoPlayerProps, VideoPlayerState } from "./types";
import { getBufferedEnd } from "./player-utils";

const initialState: VideoPlayerState = {
  currentTime: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  isMuted: false,
  isPlaying: false,
  isBuffering: false,
  isPiP: false,
  error: null,
  playbackRate: 1,
};

export function useVideoPlayer(props: VideoPlayerProps, onReady: () => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const propsRef = useRef(props);
  const onReadyRef = useRef(onReady);
  const [state, setState] = useState<VideoPlayerState>({
    ...initialState,
    isMuted: props.muted ?? false,
  });

  useEffect(() => {
    propsRef.current = props;
    onReadyRef.current = onReady;
  }, [onReady, props]);

  const updateFromVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setState((current) => ({
      ...current,
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      buffered: getBufferedEnd(video),
      volume: video.volume,
      isMuted: video.muted,
      isPlaying: !video.paused,
    }));
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = propsRef.current.muted ?? false;
    const events = ["timeupdate", "progress", "durationchange", "volumechange"];
    const onWaiting = () =>
      setState((current) => ({ ...current, isBuffering: true }));
    const onPlaying = () => {
      setState((current) => ({
        ...current,
        isBuffering: false,
        isPlaying: true,
        error: null,
      }));
      propsRef.current.onPlay?.();
    };
    const onPause = () => {
      setState((current) => ({
        ...current,
        isBuffering: false,
        isPlaying: false,
      }));
      propsRef.current.onPause?.();
    };
    const onEnded = () => {
      setState((current) => ({
        ...current,
        isPlaying: false,
        isBuffering: false,
      }));
      propsRef.current.onEnded?.();
    };
    const onLoadedMetadata = () => {
      onReadyRef.current();
      updateFromVideo();
    };
    const onError = () => {
      const error = new Error("Unable to load this video.");
      setState((current) => ({ ...current, error, isBuffering: false }));
      propsRef.current.onError?.(error);
    };

    events.forEach((event) => video.addEventListener(event, updateFromVideo));
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("error", onError);

    return () => {
      events.forEach((event) =>
        video.removeEventListener(event, updateFromVideo),
      );
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("error", onError);
    };
  }, [updateFromVideo]);

  // Apply the persisted resume position once metadata is available.
  // Lives in its own effect so it still runs when resumeTime arrives after
  // the video has already loaded its metadata (e.g. from localStorage on the
  // second client render, or from a bfcache restore).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const resumeTime = props.resumeTime;
    if (!resumeTime || resumeTime <= 0) return;

    const applyResume = () => {
      const maxResumeTime = Number.isFinite(video.duration)
        ? Math.max(0, video.duration - 1)
        : resumeTime;
      video.currentTime = Math.min(resumeTime, maxResumeTime);
    };

    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      applyResume();
      return;
    }

    video.addEventListener("loadedmetadata", applyResume, { once: true });
    return () => video.removeEventListener("loadedmetadata", applyResume);
  }, [props.resumeTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = props.muted ?? false;
  }, [props.muted]);

  const playVideo = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) await video.play();
  }, []);
  const pauseVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) video.pause();
  }, []);
  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) await video.play();
    else video.pause();
  }, []);
  const seekTo = useCallback((time: number) => {
    if (videoRef.current && Number.isFinite(time) && time >= 0) {
      videoRef.current.currentTime = time;
    }
  }, []);
  const setVolume = useCallback(
    (volume: number) => {
      if (!videoRef.current) return;
      videoRef.current.volume = Math.max(0, Math.min(1, volume));
      videoRef.current.muted = volume === 0;
      updateFromVideo();
    },
    [updateFromVideo],
  );
  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    updateFromVideo();
  }, [updateFromVideo]);
  const setPlaybackRate = useCallback((rate: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = rate;
    setState((current) => ({ ...current, playbackRate: rate }));
  }, []);
  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (document.pictureInPictureElement !== video) {
      await video.requestPictureInPicture();
    }
  }, []);

  return {
    videoRef,
    state,
    setState,
    playVideo,
    pauseVideo,
    togglePlay,
    seekTo,
    setVolume,
    toggleMute,
    setPlaybackRate,
    togglePiP,
  };
}
