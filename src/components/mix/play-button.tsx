"use client";

import { usePlayer, type PlayerTrack } from "@/hooks/use-player";
import { PlayIcon, PauseIcon } from "@phosphor-icons/react";
import LoadingSpinner from "@/components/ui/loading-spinner";

export default function PlayButton({ mix }: { mix: PlayerTrack }) {
  const {
    currentTrack,
    isPlaying,
    isLoading,
    currentTime,
    setTrack,
    play,
    pause,
  } = usePlayer();

  const isCurrent = currentTrack?.id === mix.id;
  const isCurrentLoading = isCurrent && isLoading;
  const isCurrentResumable = isCurrent && !isPlaying && currentTime > 0;
  const buttonLabel =
    isCurrent && isPlaying
      ? "Pause mix"
      : isCurrentResumable
        ? "Resume mix"
        : "Play mix";
  const buttonText =
    isCurrent && isPlaying ? "Pause" : isCurrentResumable ? "Resume" : "Play";

  const handleClick = async () => {
    if (isCurrent && isPlaying) {
      pause();
    } else if (isCurrent && !isPlaying) {
      await play();
    } else {
      await setTrack(mix, { autoplay: true });
    }
  };

  return (
    <button
      onClick={handleClick}
      type="button"
      aria-label={buttonLabel}
      className="inline-flex items-center gap-2 rounded-sm bg-primary p-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:px-6"
    >
      {isCurrentLoading ? (
        <LoadingSpinner label="Loading mix" className="size-5 text-current" />
      ) : isCurrent && isPlaying ? (
        <PauseIcon className="size-5" />
      ) : (
        <PlayIcon className="size-5" />
      )}
      <span className="hidden sm:inline">{buttonText}</span>
    </button>
  );
}
