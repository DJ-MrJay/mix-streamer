"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  AirplayIcon,
  CornersInIcon,
  CornersOutIcon,
  CheckIcon,
  PauseIcon,
  PictureInPictureIcon,
  PlayIcon,
  ScreencastIcon,
  SpeakerSimpleHighIcon,
  SpeakerSimpleSlashIcon,
  SpeedometerIcon,
} from "@phosphor-icons/react";

import type { CastKind } from "@/hooks/use-cast";
import { cn } from "@/lib/utils";

import type { VideoPlayerState } from "./types";

const rates = [0.9, 0.95, 1, 1.05, 1.1];

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
    : `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

export function PlayerControls({
  state,
  isVisible,
  isFullscreen,
  isCasting,
  isCastAvailable,
  castKind,
  isPiPEnabled,
  onPlay,
  onSeek,
  onVolume,
  onMute,
  onRate,
  onPiP,
  onFullscreen,
  onCast,
}: {
  state: VideoPlayerState;
  isVisible: boolean;
  isFullscreen: boolean;
  isCasting: boolean;
  isCastAvailable: boolean;
  castKind: CastKind | null;
  isPiPEnabled: boolean;
  onPlay: () => void;
  onSeek: (time: number) => void;
  onVolume: (volume: number) => void;
  onMute: () => void;
  onRate: (rate: number) => void;
  onPiP: () => void;
  onFullscreen: () => void;
  onCast: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: globalThis.PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menuOpen]);

  const seekFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!state.duration) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (event.clientX - bounds.left) / bounds.width),
    );
    onSeek(ratio * state.duration);
  };

  const handleSeekPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    seekFromPointer(event);
  };

  const handleSeekPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const controlsVisible = !state.isPlaying || isVisible || menuOpen;
  const progress = state.duration
    ? Math.min(100, (state.currentTime / state.duration) * 100)
    : 0;
  const buffered = state.duration
    ? Math.min(100, (state.buffered / state.duration) * 100)
    : 0;
  const remaining = state.duration
    ? Math.max(0, state.duration - state.currentTime)
    : 0;
  const castOverlayVisible = controlsVisible || isCasting;

  const renderCastControl = (placement: "inline" | "overlay") => (
    <button
      type="button"
      onClick={onCast}
      className={cn(
        "rounded p-2 hover:bg-white/15",
        placement === "inline" ? "hidden sm:flex" : "flex",
        placement === "overlay" && "absolute right-3 top-3 z-20 sm:hidden",
        placement === "overlay" &&
          (castOverlayVisible
            ? "opacity-100"
            : "pointer-events-none opacity-0"),
        isCasting ? "text-my-light-blue" : "text-white",
      )}
      aria-label={
        isCasting
          ? castKind === "airplay"
            ? "Change AirPlay device"
            : "Stop casting"
          : castKind === "airplay"
            ? "AirPlay video"
            : "Cast video"
      }
    >
      {castKind === "airplay" ? (
        <AirplayIcon size={19} />
      ) : (
        <ScreencastIcon size={19} />
      )}
    </button>
  );

  const bottomBar = (
    <div
      className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-3 pt-14 text-white transition-opacity duration-200 sm:px-4 ${
        controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="mb-1 sm:mb-2 px-2 flex items-center gap-2 font-sans">
        <span className="shrink-0 text-xs tabular-nums text-white/85">
          {formatTime(state.currentTime)}
        </span>
        <div
          className={`group/seek h-3 flex-1 cursor-pointer touch-none select-none py-1 ${
            isDragging ? "cursor-grabbing" : ""
          }`}
          onPointerDown={handleSeekPointerDown}
          onPointerMove={(event) => {
            if (isDragging) seekFromPointer(event);
          }}
          onPointerUp={handleSeekPointerEnd}
          onPointerCancel={handleSeekPointerEnd}
          onKeyDown={(event) => {
            if (!state.duration) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
              event.preventDefault();
              onSeek(Math.max(0, state.currentTime - 5));
            } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
              event.preventDefault();
              onSeek(Math.min(state.duration, state.currentTime + 5));
            } else if (event.key === "Home") {
              event.preventDefault();
              onSeek(0);
            } else if (event.key === "End") {
              event.preventDefault();
              onSeek(Math.max(0, state.duration - 1));
            }
          }}
          role="slider"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={state.duration}
          aria-valuenow={state.currentTime}
          aria-valuetext={`${formatTime(state.currentTime)} of ${formatTime(state.duration)}`}
          aria-disabled={!state.duration}
          tabIndex={0}
        >
          <div className="relative h-1 rounded-full bg-white/30 transition-all group-hover/seek:h-1.5">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/45"
              style={{ width: `${buffered}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-my-dark-blue to-my-light-blue"
              style={{ width: `${progress}%` }}
            />
            <div
              className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white shadow transition-opacity group-hover/seek:opacity-100 group-focus-visible/seek:opacity-100 ${
                isDragging ? "opacity-100" : "opacity-0"
              }`}
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>
        <span className="shrink-0 text-xs tabular-nums text-white/85">
          -{formatTime(remaining)}
        </span>
      </div>

      <div className="flex items-center gap-1 font-sans sm:gap-2">
        <button
          type="button"
          onClick={onPlay}
          className="rounded p-2 hover:bg-white/15 focus-visible:outline-2"
          aria-label={state.isPlaying ? "Pause video" : "Play video"}
          aria-pressed={state.isPlaying}
        >
          {state.isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
        </button>
        <button
          type="button"
          onClick={onMute}
          className="rounded p-2 hover:bg-white/15 focus-visible:outline-2"
          aria-label={state.isMuted ? "Unmute video" : "Mute video"}
        >
          {state.isMuted || state.volume === 0 ? (
            <SpeakerSimpleSlashIcon size={20} />
          ) : (
            <SpeakerSimpleHighIcon size={20} />
          )}
        </button>
        <input
          aria-label="Video volume"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={state.isMuted ? 0 : state.volume}
          onChange={(event) => onVolume(Number(event.target.value))}
          className="hidden h-1 w-20 accent-[var(--my-light-blue)] sm:block"
        />
        <span className="flex-1" />
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded p-2 hover:bg-white/15"
            aria-label="Video settings"
            aria-expanded={menuOpen}
          >
            <SpeedometerIcon size={19} />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 bottom-full z-50 min-w-40 rounded-sm border border-border bg-popover/90 p-1 text-sm text-popover-foreground shadow-xl sm:mb-5"
              role="menu"
              aria-label="Playback speed"
            >
              <p className="border-b border-border px-2 py-1.5 text-xs font-medium uppercase tracking-widest text-muted-foreground sm:px-3 sm:py-2">
                Playback speed
              </p>
              {rates.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  role="menuitemradio"
                  aria-checked={state.playbackRate === rate}
                  onClick={() => {
                    onRate(rate);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left transition hover:bg-accent sm:px-3 sm:py-2"
                >
                  <span>{rate}x</span>
                  {state.playbackRate === rate ? (
                    <CheckIcon
                      className="text-my-light-blue"
                      size={16}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
        {isPiPEnabled && !isCasting && (
          <button
            type="button"
            onClick={onPiP}
            className="rounded p-2 hover:bg-white/15"
            aria-label={
              state.isPiP ? "Exit picture in picture" : "Picture in picture"
            }
          >
            <PictureInPictureIcon size={19} />
          </button>
        )}
        {(isCastAvailable || isCasting) && renderCastControl("inline")}
        <button
          type="button"
          onClick={onFullscreen}
          className="rounded p-2 hover:bg-white/15"
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {isFullscreen ? (
            <CornersInIcon size={19} />
          ) : (
            <CornersOutIcon size={19} />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {bottomBar}
      {(isCastAvailable || isCasting) && renderCastControl("overlay")}
    </>
  );
}
