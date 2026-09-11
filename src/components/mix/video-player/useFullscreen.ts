import { useCallback, useEffect, useState } from "react";

type OrientationApi = {
  lock?: (orientation: string) => Promise<void> | void;
  unlock?: () => void;
};

type OrientationSource = {
  orientation?: OrientationApi;
};

type ScreenWithOrientation = Screen & OrientationSource;

const getOrientationApi = (
  orientationSource?: Screen | OrientationSource,
): OrientationApi | undefined => {
  if (typeof screen === "undefined") return undefined;

  const source = orientationSource as OrientationSource | undefined;
  const orientation =
    source?.orientation ?? (screen as ScreenWithOrientation).orientation;

  if (!orientation) return undefined;

  return {
    lock:
      typeof orientation.lock === "function"
        ? orientation.lock.bind(orientation)
        : undefined,
    unlock:
      typeof orientation.unlock === "function"
        ? orientation.unlock.bind(orientation)
        : undefined,
  };
};

export async function lockVideoOrientation(
  orientationSource?: Screen | OrientationSource,
  desiredOrientation: "landscape" | "portrait" | "any" = "landscape",
): Promise<boolean> {
  const orientation = getOrientationApi(orientationSource);
  if (!orientation?.lock) return false;

  try {
    await orientation.lock(desiredOrientation);
    return true;
  } catch {
    return false;
  }
}

export async function unlockVideoOrientation(
  orientationSource?: Screen | OrientationSource,
): Promise<boolean> {
  const orientation = getOrientationApi(orientationSource);
  if (!orientation?.unlock) return false;

  try {
    orientation.unlock();
    return true;
  } catch {
    return false;
  }
}

export function useFullscreen(containerRef: React.RefObject<HTMLDivElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [containerRef]);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;

    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
        await unlockVideoOrientation();
        setIsFullscreen(false);
        return;
      }

      const isMobile =
        typeof window !== "undefined" &&
        window.matchMedia("(max-width: 640px)").matches;

      await containerRef.current.requestFullscreen({ navigationUI: "hide" });

      if (isMobile) {
        await lockVideoOrientation(undefined, "landscape");
      }

      setIsFullscreen(true);
    } catch {
      await unlockVideoOrientation();
      setIsFullscreen(false);
    }
  }, [containerRef]);

  return { isFullscreen, toggleFullscreen };
}