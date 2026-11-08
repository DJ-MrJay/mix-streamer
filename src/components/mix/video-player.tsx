"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import { usePersistentVideoPlayer } from "./video-player/persistent-video-player";

const getStorageKey = (mixId: string) => `mix-streamer-video-resume:${mixId}`;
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
  return () => {
    window.removeEventListener("storage", onChange);
  };
};

export default function VideoPlayer({
  mixId,
  poster,
  title,
  autoPlay = false,
  nextMixes = [],
  className,
}: {
  mixId: string;
  poster: string | null;
  title: string;
  autoPlay?: boolean;
  nextMixes?: string[];
  className?: string;
}) {
  const router = useRouter();
  const { registerVideo, setAnchor } = usePersistentVideoPlayer();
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
    },
    [mixId],
  );
  const clearResume = useCallback(() => {
    const key = getStorageKey(mixId);
    fallbackResumeTimes.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {}
  }, [mixId]);
  const playNextMix = useCallback(() => {
    if (!nextMixes.length) return;
    const nextHref = nextMixes[Math.floor(Math.random() * nextMixes.length)];
    router.replace(`${nextHref}?autoplay=1`, { scroll: false });
  }, [nextMixes, router]);

  useEffect(() => {
    registerVideo({
      mixId,
      poster,
      title,
      autoPlay,
      onEnded: playNextMix,
      resumeTime,
      onResumeTimeChange: persist,
      onClearResumeTime: clearResume,
    });
  }, [
    autoPlay,
    clearResume,
    mixId,
    persist,
    playNextMix,
    poster,
    registerVideo,
    resumeTime,
    title,
  ]);

  return (
    <div
      ref={setAnchor}
      className={`aspect-video w-full bg-black ${className ?? ""}`}
      aria-label={`${title} video player`}
    />
  );
}
