"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AppImage from "@/components/ui/app-image";
import { usePlayer } from "@/hooks/use-player";
import { useCast } from "@/hooks/use-cast";
import { getMixHref } from "@/lib/mix-routes";
import {
  Cast,
  Gauge,
  Loader2,
  Music2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const PLAYBACK_RATES = [0.9, 0.95, 1, 1.05, 1.1];

const shouldIgnorePlayerShortcut = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.closest("input, textarea, select, button, a, summary")) {
    return true;
  }

  const contentEditableAncestor = target.closest("[contenteditable]");
  return (
    contentEditableAncestor instanceof HTMLElement &&
    contentEditableAncestor.isContentEditable
  );
};

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    toggle,
    seek,
    currentTime,
    duration,
    isLoading,
    error,
    audio,
  } = usePlayer();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);
  const { isCasting, isCastAvailable, toggleCast } = useCast({
    title: currentTrack?.title ?? "DJ Mr. Jay Mix",
    poster: currentTrack?.cover_image_url,
    mediaKey: currentTrack?.id,
    mediaRef: audioRef,
  });

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const hasPlayableTrack = Boolean(currentTrack && audio);

  // Update volume when changed
  useEffect(() => {
    const currentAudio = usePlayer.getState().audio;

    if (currentAudio) {
      currentAudio.volume = isMuted ? 0 : volume;
    }
  }, [currentTrack?.id, volume, isMuted]);

  useEffect(() => {
    if (audio) {
      audio.playbackRate = playbackRate;
    }
  }, [audio, playbackRate]);

  useEffect(() => {
    if (!isSpeedMenuOpen) {
      return;
    }

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!speedMenuRef.current?.contains(event.target as Node)) {
        setIsSpeedMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSpeedMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isSpeedMenuOpen]);

  // Format time (seconds to HH:MM:SS or MM:SS)
  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";

    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
        .toString()
        .padStart(2, "0")}`;
    }

    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const seekToClientX = useCallback(
    (clientX: number) => {
      if (!progressRef.current || !hasPlayableTrack || !duration) return;

      const rect = progressRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newTime = percentage * duration;

      seek(newTime);
    },
    [duration, hasPlayableTrack, seek],
  );

  const handleProgressPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!hasPlayableTrack || !duration) return;

    event.preventDefault();
    const pointerId = event.pointerId;
    const target = event.currentTarget;

    target.setPointerCapture(pointerId);
    setIsSeeking(true);
    seekToClientX(event.clientX);

    const handlePointerMove = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) {
        return;
      }

      pointerEvent.preventDefault();
      seekToClientX(pointerEvent.clientX);
    };

    const stopSeeking = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) {
        return;
      }

      setIsSeeking(false);

      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }

      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopSeeking);
      window.removeEventListener("pointercancel", stopSeeking);
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: false,
    });
    window.addEventListener("pointerup", stopSeeking);
    window.addEventListener("pointercancel", stopSeeking);
  };

  // Calculate progress percentage
  const progressPercentage = duration
    ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
    : 0;

  // Toggle mute
  const toggleMute = () => {
    if (!hasPlayableTrack) {
      return;
    }
    setIsMuted((muted) => !muted);
  };

  // Handle volume change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasPlayableTrack) {
      return;
    }
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handlePlaybackRateChange = (rate: number) => {
    if (!hasPlayableTrack) {
      return;
    }
    setPlaybackRate(rate);
    setIsSpeedMenuOpen(false);
  };

  const skipBy = (seconds: number) => {
    if (!hasPlayableTrack || !duration) {
      return;
    }
    seek(Math.max(0, Math.min(duration, currentTime + seconds)));
  };

  // Handle keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!currentTrack) return;

      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        shouldIgnorePlayerShortcut(event.target)
      ) {
        return;
      }

      switch (event.code) {
        case "Space":
          if (event.repeat) {
            return;
          }
          event.preventDefault();
          void toggle();
          break;
        case "ArrowLeft":
          event.preventDefault();
          seek(Math.max(0, currentTime - 5));
          break;
        case "ArrowRight":
          event.preventDefault();
          seek(Math.min(duration, currentTime + 5));
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTime, currentTrack, duration, seek, toggle]);

  const currentMixHref = currentTrack
    ? getMixHref({
        slug: currentTrack.slug ?? null,
        media_type: currentTrack.media_type ?? "audio",
      })
    : null;

  const title = currentTrack?.title ?? "Welcome to DJ Mr. Jay Mixes";
  const artist = currentTrack?.artist ?? "Select a mix to start listening";

  return (
    <>
      {/* Main player bar */}
      <div
        data-player-bar
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="pointer-events-auto relative overflow-visible border-t border-white/10 bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 shadow-[0_-10px_35px_rgba(0,0,0,0.25)]">
          {/* Progress bar - clickable */}
          <div
            ref={progressRef}
            className={`group absolute inset-x-0 top-0 z-10 h-5 touch-none ${
              hasPlayableTrack && duration
                ? "cursor-pointer"
                : "cursor-not-allowed"
            }`}
            onPointerDown={handleProgressPointerDown}
            role="slider"
            aria-label="Seek playback"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, Math.round(duration))}
            aria-valuenow={Math.round(currentTime)}
            aria-disabled={!hasPlayableTrack || !duration}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-white/15">
              <div
                className="h-full rounded-r-full bg-gradient-to-r from-blue-500 via-sky-400 to-purple-500 transition group-hover:from-blue-400 group-hover:via-sky-300 group-hover:to-purple-400"
                style={{ width: `${progressPercentage}%` }}
              />
              <div
                className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow-lg transition ${
                  isSeeking
                    ? "scale-110 opacity-100"
                    : "group-hover:scale-105 group-hover:opacity-100"
                }`}
                style={{ left: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <div className="mx-auto grid min-h-[4.5rem] max-w-7xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-3 pt-4 pb-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-x-4 sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              {/* Mobile-only play/pause button (replaces cover art) */}
              <button
                type="button"
                onClick={() => void toggle()}
                disabled={!hasPlayableTrack || isLoading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white text-white transition hover:scale-105 disabled:cursor-not-allowed disabled:border-white/35 disabled:text-white/35 disabled:hover:scale-100 sm:hidden"
                aria-label={
                  hasPlayableTrack
                    ? isPlaying
                      ? "Pause playback"
                      : "Play mix"
                    : "Play mix (no audio loaded)"
                }
              >
                {isLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={20} fill="currentColor" />
                ) : (
                  <Play size={20} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              {/* Cover art - hidden on mobile, shown from sm up */}
              {currentTrack ? (
                currentMixHref ? (
                  <Link
                    href={currentMixHref}
                    className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-gradient-to-br from-blue-500 to-purple-500 sm:flex"
                    aria-label={`Open ${currentTrack.title}`}
                  >
                    {currentTrack.cover_image_url ? (
                      <AppImage
                        src={currentTrack.cover_image_url}
                        alt=""
                        fill
                        sizes="48px"
                        className="rounded-sm object-cover"
                      />
                    ) : (
                      <Music2 size={20} className="text-white" />
                    )}
                  </Link>
                ) : (
                  <div className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-gradient-to-br from-blue-500 to-purple-500 sm:flex">
                    {currentTrack.cover_image_url ? (
                      <AppImage
                        src={currentTrack.cover_image_url}
                        alt=""
                        fill
                        sizes="48px"
                        className="rounded-sm object-cover"
                      />
                    ) : (
                      <Music2 size={20} className="text-white" />
                    )}
                  </div>
                )
              ) : (
                <div className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-white/10 bg-white/5 text-white/40 sm:flex">
                  <Music2 size={20} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                {currentTrack && currentMixHref ? (
                  <Link href={currentMixHref} className="block min-w-0">
                    <h4 className="truncate text-sm font-medium text-white transition hover:text-white/85">
                      {title}
                    </h4>
                  </Link>
                ) : (
                  <h4
                    className={`truncate text-sm font-medium ${
                      currentTrack ? "text-white" : "text-white/60"
                    }`}
                  >
                    {title}
                  </h4>
                )}
                <div className="flex items-center gap-2">
                  {currentTrack && currentMixHref && currentTrack.artist ? (
                    <Link
                      href={currentMixHref}
                      className="min-w-0 truncate text-xs text-gray-400 transition hover:text-gray-200"
                    >
                      {artist}
                    </Link>
                  ) : (
                    <p className="truncate text-xs text-gray-400">{artist}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex min-w-0 items-center justify-self-center gap-2">
              <button
                type="button"
                onClick={() => skipBy(-10)}
                disabled={!hasPlayableTrack || !duration}
                className="flex h-10 w-10 items-center justify-center rounded-sm text-gray-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Skip back 10 seconds"
              >
                <RotateCcw size={18} />
              </button>

              {/* Centered play/pause - hidden on mobile (mobile one is on the left) */}
              <button
                type="button"
                onClick={() => void toggle()}
                disabled={!hasPlayableTrack || isLoading}
                className="hidden h-10 w-10 items-center justify-center rounded-full border-2 border-white text-white transition hover:scale-105 disabled:cursor-not-allowed disabled:border-white/35 disabled:text-white/35 disabled:hover:scale-100 sm:flex"
                aria-label={
                  hasPlayableTrack
                    ? isPlaying
                      ? "Pause playback"
                      : "Play mix"
                    : "Play mix (no audio loaded)"
                }
              >
                {isLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={20} fill="currentColor" />
                ) : (
                  <Play size={20} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skipBy(10)}
                disabled={!hasPlayableTrack || !duration}
                className="flex h-10 w-10 items-center justify-center rounded-sm text-gray-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Skip forward 10 seconds"
              >
                <RotateCw size={18} />
              </button>
            </div>

            <div className="flex min-w-0 items-center justify-self-end gap-4">
              <div
                className={`hidden shrink-0 px-1 text-sm tabular-nums sm:block ${
                  hasPlayableTrack ? "text-white/80" : "text-white/35"
                }`}
              >
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>

              <div
                className={`group/volume hidden h-10 w-10 shrink-0 items-center overflow-hidden rounded-sm transition-[width] duration-200 ease-out sm:flex ${
                  hasPlayableTrack
                    ? "hover:w-[7rem] focus-within:w-[7rem]"
                    : "pointer-events-none"
                }`}
              >
                <button
                  type="button"
                  onClick={toggleMute}
                  disabled={!hasPlayableTrack}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-gray-300 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label={
                    hasPlayableTrack
                      ? isMuted || volume === 0
                        ? "Unmute"
                        : "Mute"
                      : "Mute (no audio loaded)"
                  }
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX size={18} />
                  ) : (
                    <Volume2 size={18} />
                  )}
                </button>

                <div className="flex h-full w-0 shrink-0 items-center overflow-hidden opacity-0 transition-[width,opacity] duration-200 ease-out group-hover/volume:w-20 group-hover/volume:opacity-100 group-focus-within/volume:w-20 group-focus-within/volume:opacity-100">
                  <input
                    aria-label="Volume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    disabled={!hasPlayableTrack}
                    className="h-0.5 w-16 cursor-pointer appearance-none self-center rounded-lg disabled:cursor-not-allowed"
                    style={{
                      background: `linear-gradient(to right, white 0%, white ${
                        (isMuted ? 0 : volume) * 100
                      }%, #4a5568 ${(isMuted ? 0 : volume) * 100}%, #4a5568 100%)`,
                    }}
                  />
                </div>
              </div>

              <div ref={speedMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSpeedMenuOpen((open) => !open)}
                  disabled={!hasPlayableTrack}
                  className="relative flex h-10 w-10 items-center justify-center rounded-sm text-gray-300 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label={`Playback speed: ${playbackRate}x`}
                  aria-expanded={isSpeedMenuOpen}
                  aria-haspopup="menu"
                >
                  <Gauge size={18} />
                </button>

                {isSpeedMenuOpen ? (
                  <div
                    className="absolute right-0 bottom-full z-50 mb-6 min-w-36 rounded-sm border border-white/10 bg-black/80 p-1 text-sm text-white shadow-xl"
                    role="menu"
                    aria-label="Playback speed"
                  >
                    <p className="px-3 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white/45">
                      Speed
                    </p>
                    {PLAYBACK_RATES.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        role="menuitemradio"
                        aria-checked={playbackRate === rate}
                        onClick={() => handlePlaybackRateChange(rate)}
                        className="flex w-full items-center justify-between rounded-sm px-3 py-2 text-left transition"
                      >
                        <span>{rate}x</span>
                        {playbackRate === rate ? (
                          <span className="text-sky-300" aria-hidden="true">
                            •
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {isCastAvailable || isCasting ? (
                <button
                  type="button"
                  onClick={() => void toggleCast()}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-gray-300 transition hover:text-white ${
                    isCasting ? "text-red-400 hover:text-red-300" : ""
                  }`}
                  aria-label={isCasting ? "Stop casting audio" : "Cast audio"}
                >
                  <Cast size={18} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div
          className="fixed right-4 left-4 z-50 animate-slide-up rounded-lg bg-red-600 px-4 py-3 text-white shadow-lg"
          style={{
            bottom: "calc(5.75rem + env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button
              type="button"
              onClick={() => usePlayer.setState({ error: null })}
              className="ml-4 text-white hover:text-gray-200"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Add CSS for animations */}
      <style jsx>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slide-up {
          animation: slideUp 0.3s ease-out;
        }

        input[type="range"] {
          -webkit-appearance: none;
          transition:
            opacity 200ms ease,
            width 200ms ease;
        }

        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
        }

        input[type="range"]::-webkit-slider-thumb:hover {
          transform: scale(1.2);
        }
      `}</style>
    </>
  );
}
