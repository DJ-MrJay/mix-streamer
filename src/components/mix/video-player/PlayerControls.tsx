"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ScreencastIcon,
  CheckIcon,
  SpeedometerIcon,
  ArrowsOutIcon,
  ArrowsInIcon,
  PauseIcon,
  PictureInPictureIcon,
  PlayIcon,
  GearIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
} from "@phosphor-icons/react";

import { formatTime } from "./player-utils";
import type { QualityLevel, VideoPlayerState } from "./types";

const rates = [0.9, 0.95, 1.0, 1.05, 1.1];
const HIDE_DELAY_MS = 2800;

export function PlayerControls({
  state,
  levels,
  currentLevel,
  isFullscreen,
  isCasting,
  isMobile,
  mobileControlsVisible,
  containerRef,
  onPlay,
  onSeek,
  onVolume,
  onMute,
  onQuality,
  onRate,
  onPiP,
  onFullscreen,
  onCast,
}: {
  state: VideoPlayerState;
  levels: QualityLevel[];
  currentLevel: number;
  isFullscreen: boolean;
  isCasting: boolean;
  isMobile: boolean;
  mobileControlsVisible: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onPlay: () => void;
  onSeek: (time: number) => void;
  onVolume: (volume: number) => void;
  onMute: () => void;
  onQuality: (level: number) => void;
  onRate: (rate: number) => void;
  onPiP: () => void;
  onFullscreen: () => void;
  onCast: () => void;
}) {
  const [visible, setVisible] = useState(true);
  const [menu, setMenu] = useState<"settings" | "speed" | "quality" | null>(
    null,
  );
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPlayingRef = useRef(state.isPlaying);
  const menuStateRef = useRef(menu);
  const menuPopupRef = useRef<HTMLDivElement | null>(null);
  const settingsButtonRef = useRef<HTMLButtonElement | null>(null);

  // Keep refs in sync so pointer handlers always see fresh values.
  useEffect(() => {
    isPlayingRef.current = state.isPlaying;
    menuStateRef.current = menu;
  }, [state.isPlaying, menu]);

  const controlsShouldDisplay =
    !state.isPlaying ||
    (isMobile && mobileControlsVisible) ||
    (!isMobile && visible);

  // Pointer activity anywhere on the player reveals the controls (YouTube-style).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scheduleHide = () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => {
        if (isPlayingRef.current && !menuStateRef.current) {
          setVisible(false);
        }
      }, HIDE_DELAY_MS);
    };

    const handleActivity = () => {
      setVisible(true);
      if (isPlayingRef.current) scheduleHide();
    };

    const handleLeave = () => {
      if (isPlayingRef.current && !menuStateRef.current) {
        if (hideTimer.current) clearTimeout(hideTimer.current);
        setVisible(false);
      }
    };

    container.addEventListener("pointermove", handleActivity);
    container.addEventListener("pointerdown", handleActivity);
    container.addEventListener("pointerleave", handleLeave);
    return () => {
      container.removeEventListener("pointermove", handleActivity);
      container.removeEventListener("pointerdown", handleActivity);
      container.removeEventListener("pointerleave", handleLeave);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [containerRef]);

  // React to playback/menu changes: pause keeps them pinned, play schedules hide.
  useEffect(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (!state.isPlaying) {
      return;
    }
    if (!menu) {
      hideTimer.current = setTimeout(() => setVisible(false), HIDE_DELAY_MS);
    }
  }, [state.isPlaying, menu]);

  // Dismiss the settings menu on any pointerdown outside of it or its trigger.
  useEffect(() => {
    if (!menu) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuPopupRef.current?.contains(target)) return;
      if (settingsButtonRef.current?.contains(target)) return;
      setMenu(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menu]);

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (event.clientX - bounds.left) / bounds.width),
    );
    onSeek(ratio * state.duration);
  };

  const handleSeekPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingSeek(true);
    seekFromPointer(event);
  };

  const handleSeekPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeek) return;
    seekFromPointer(event);
  };

  const handleSeekPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDraggingSeek(false);
  };

  const handleSeekKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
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
  };

  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 pb-3 pt-14 text-white transition-opacity duration-200 sm:px-4 ${controlsShouldDisplay ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      {(!isMobile || mobileControlsVisible || state.isPlaying || !state.isPlaying) && (
        <div
          className="group/seek mb-2 h-3 cursor-pointer py-1"
          onPointerDown={handleSeekPointerDown}
          onPointerMove={handleSeekPointerMove}
          onPointerUp={handleSeekPointerEnd}
          onPointerCancel={handleSeekPointerEnd}
          onKeyDown={handleSeekKeyDown}
          role="slider"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={state.duration}
          aria-valuenow={state.currentTime}
          tabIndex={0}
          aria-valuetext={`${formatTime(state.currentTime)} of ${formatTime(state.duration)}`}
        >
          <div className="relative h-1 rounded-full bg-white/30 group-hover/seek:h-1.5">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/35"
              style={{
                width: `${state.duration ? (state.buffered / state.duration) * 100 : 0}%`,
              }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-my-light-blue to-my-dark-blue transition-[filter] group-hover/seek:brightness-110"
              style={{
                width: `${state.duration ? (state.currentTime / state.duration) * 100 : 0}%`,
              }}
            />
            <div className="absolute left-0 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white shadow-lg" style={{ left: `${state.duration ? (state.currentTime / state.duration) * 100 : 0}%`}} />
          </div>
        </div>
      )}
      <div className="flex items-center gap-1 sm:gap-2">
        {!isMobile && (
          <button
            type="button"
            onClick={onPlay}
            className="rounded p-2 hover:bg-white/15 focus-visible:outline-2"
            aria-label={state.isPlaying ? "Pause" : "Play"}
            aria-pressed={state.isPlaying}
          >
            {state.isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
          </button>
        )}
        {!isMobile && (
          <>
            <button
              type="button"
              onClick={onMute}
              className="rounded p-2 hover:bg-white/15 focus-visible:outline-2"
              aria-label={state.isMuted ? "Unmute" : "Mute"}
            >
              {state.isMuted || state.volume === 0 ? (
                <SpeakerSlashIcon size={20} />
              ) : (
                <SpeakerHighIcon size={20} />
              )}
            </button>
            <input
              aria-label="Volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.isMuted ? 0 : state.volume}
              onChange={(event) => onVolume(Number(event.target.value))}
              className="hidden h-1 w-20 accent-blue-500 sm:block"
            />
          </>
        )}
        <span className="ml-1 text-xs tabular-nums text-white/80">
          {`${formatTime(state.currentTime)} / ${formatTime(state.duration)}`}
        </span>
        <span className="flex-1" />
        <button
          ref={settingsButtonRef}
          type="button"
          onClick={() => setMenu(menu === "settings" ? null : "settings")}
          className="rounded p-2 hover:bg-white/15"
          aria-label="Settings"
          aria-expanded={menu === "settings"}
        >
          <GearIcon size={19} />
        </button>
        <button
          type="button"
          onClick={onPiP}
          className="hidden rounded p-2 hover:bg-white/15 md:block"
          aria-label="Picture in picture"
        >
          <PictureInPictureIcon size={19} />
        </button>
        <button
          type="button"
          onClick={onCast}
          className={`rounded p-2 hover:bg-white/15 ${isCasting ? "text-red-400" : ""}`}
          aria-label={isCasting ? "Stop casting" : "Cast video"}
        >
          <ScreencastIcon size={19} />
        </button>
        <button
          type="button"
          onClick={onFullscreen}
          className="rounded p-2 hover:bg-white/15"
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {isFullscreen ? <ArrowsInIcon size={19} /> : <ArrowsOutIcon size={19} />}
        </button>
      </div>
      {menu && (
        <div ref={menuPopupRef}>
          {menu === "settings" && (
            <div className="absolute right-3 bottom-14 min-w-44 rounded-lg border border-white/15 bg-black/95 p-1 text-sm shadow-xl sm:right-4">
              <button
                type="button"
                onClick={() => setMenu("quality")}
                className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10"
              >
                Quality{" "}
                <span>
                  {currentLevel < 0
                    ? "Auto"
                    : levels.find((level) => level.index === currentLevel)
                        ?.label}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMenu("speed")}
                className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10"
              >
                Playback speed <span>{state.playbackRate}x</span>
              </button>
            </div>
          )}
          {menu === "quality" && (
            <ChoiceMenu
              title="Quality"
              options={[
                { label: "Auto", value: -1 },
                ...levels.map((level) => ({
                  label: level.label,
                  value: level.index,
                })),
              ]}
              selected={currentLevel}
              onSelect={(value) => {
                onQuality(value);
                setMenu(null);
              }}
              onBack={() => setMenu("settings")}
            />
          )}
          {menu === "speed" && (
            <ChoiceMenu
              title="Playback speed"
              options={rates.map((rate) => ({
                label: `${rate}x`,
                value: rate,
              }))}
              selected={state.playbackRate}
              onSelect={(value) => {
                onRate(value);
                setMenu(null);
              }}
              onBack={() => setMenu("settings")}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ChoiceMenu({
  title,
  options,
  selected,
  onSelect,
  onBack,
}: {
  title: string;
  options: { label: string; value: number }[];
  selected: number;
  onSelect: (value: number) => void;
  onBack: () => void;
}) {
  return (
    <div className="absolute right-3 bottom-14 min-w-44 rounded-lg border border-white/15 bg-black/95 p-1 text-sm shadow-xl sm:right-4">
      <button
        type="button"
        onClick={onBack}
        className="mb-1 flex w-full items-center gap-2 border-b border-white/10 px-3 py-2 text-left font-semibold"
      >
        <SpeedometerIcon size={15} /> {title}
      </button>
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          onClick={() => onSelect(option.value)}
          className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10"
        >
          {option.label}
          {selected === option.value && <CheckIcon size={15} />}
        </button>
      ))}
    </div>
  );
}
