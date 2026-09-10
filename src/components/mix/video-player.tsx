"use client";

import { useCallback, useSyncExternalStore } from "react";

import { VideoPlayer as CustomVideoPlayer } from "./video-player/VideoPlayer";

const getStorageKey = (mixId: string) => `mix-streamer-video-resume:${mixId}`;
const resumeChangedEvent = "mix-streamer-video-resume-change";
const fallbackResumeTimes = new Map<string, number>();

const readResumeTime = (mixId: string) => {
  const key = getStorageKey(mixId);
  if (typeof window === "undefined") return fallbackResumeTimes.get(key) ?? 0;
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return fallbackResumeTimes.get(key) ?? 0;
  }
};

const subscribe = (onChange: () => void) => {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", onChange);
  window.addEventListener(resumeChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(resumeChangedEvent, onChange);
  };
};

export default function VideoPlayer({
  mixId,
  poster,
  title,
  className,
}: {
  mixId: string;
  poster: string | null;
  title: string;
  className?: string;
}) {
  const resumeTime = useSyncExternalStore(
    subscribe,
    () => readResumeTime(mixId),
    () => 0,
  );
  const persist = useCallback(
    (time: number, duration: number) => {
      const key = getStorageKey(mixId);
      try {
        if (!time || (duration > 0 && time >= duration - 1)) {
          fallbackResumeTimes.delete(key);
          window.localStorage.removeItem(key);
        } else {
          const safeTime = Math.floor(time);
          fallbackResumeTimes.set(key, safeTime);
          window.localStorage.setItem(key, String(safeTime));
        }
      } catch {
        fallbackResumeTimes.set(key, Math.max(0, Math.floor(time)));
      }
      window.dispatchEvent(new Event(resumeChangedEvent));
    },
    [mixId],
  );
  const clearResume = useCallback(() => {
    const key = getStorageKey(mixId);
    fallbackResumeTimes.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
    }
    window.dispatchEvent(new Event(resumeChangedEvent));
  }, [mixId]);

  return (
    <CustomVideoPlayer
      key={mixId}
      src={`/api/stream/${mixId}`}
      poster={poster}
      title={title}
      className={className}
      resumeTime={resumeTime}
      onResumeTimeChange={persist}
      onClearResumeTime={clearResume}
    />
  );
}
