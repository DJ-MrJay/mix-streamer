"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import { VideoPlayer as CustomVideoPlayer } from "./video-player/VideoPlayer";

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

  return (
    <CustomVideoPlayer
      key={mixId}
      src={`/api/stream/${mixId}`}
      poster={poster}
      title={title}
      className={className}
      autoPlay={autoPlay}
      onEnded={playNextMix}
      resumeTime={resumeTime}
      onResumeTimeChange={persist}
      onClearResumeTime={clearResume}
    />
  );
}
