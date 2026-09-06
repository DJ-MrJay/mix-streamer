import { useEffect } from "react";

export function useKeyboardShortcuts({
  containerRef,
  videoRef,
  togglePlay,
  toggleMute,
  seekBy,
  toggleFullscreen,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  togglePlay: () => void;
  toggleMute: () => void;
  seekBy: (seconds: number) => void;
  toggleFullscreen: () => void;
}) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
      if (!videoRef.current) return;
      switch (event.key.toLowerCase()) {
        case " ":
        case "k":
          event.preventDefault();
          togglePlay();
          break;
        case "m":
          toggleMute();
          break;
        case "arrowleft":
          seekBy(-5);
          break;
        case "arrowright":
          seekBy(5);
          break;
        case "f":
          toggleFullscreen();
          break;
      }
    };

    container.addEventListener("keydown", handleKeyDown);
    return () => container.removeEventListener("keydown", handleKeyDown);
  }, [containerRef, seekBy, toggleFullscreen, toggleMute, togglePlay, videoRef]);
}