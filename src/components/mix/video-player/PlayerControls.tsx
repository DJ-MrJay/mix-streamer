"use client";

import { useEffect, useRef, useState } from "react";
import {
  Captions,
  Cast,
  Check,
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";

import { formatTime } from "./player-utils";
import type { QualityLevel, VideoPlayerState } from "./types";

const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function PlayerControls({
  state,
  levels,
  currentLevel,
  isFullscreen,
  isCasting,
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
  const [menu, setMenu] = useState<"settings" | "speed" | "quality" | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!state.isPlaying) return;
    hideTimer.current = setTimeout(() => setVisible(false), 2800);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [state.isPlaying, state.currentTime, menu]);

  const show = () => {
    setVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
  };
  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    onSeek(ratio * state.duration);
  };

  return (
    <div className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 pb-3 pt-14 text-white transition-opacity duration-200 sm:px-4 ${visible || !state.isPlaying ? "opacity-100" : "pointer-events-none opacity-0"}`} onPointerMove={show}>
      <div className="group/seek mb-2 h-3 cursor-pointer py-1" onPointerDown={seekFromPointer} role="slider" aria-label="Video progress" aria-valuemin={0} aria-valuemax={state.duration} aria-valuenow={state.currentTime} tabIndex={0}>
        <div className="relative h-1 rounded-full bg-white/30 group-hover/seek:h-1.5">
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${state.duration ? (state.buffered / state.duration) * 100 : 0}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-red-500" style={{ width: `${state.duration ? (state.currentTime / state.duration) * 100 : 0}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <button type="button" onClick={onPlay} className="rounded p-2 hover:bg-white/15 focus-visible:outline-2" aria-label={state.isPlaying ? "Pause" : "Play"}>{state.isPlaying ? <Pause size={20} /> : <Play size={20} />}</button>
        <button type="button" onClick={onMute} className="rounded p-2 hover:bg-white/15 focus-visible:outline-2" aria-label={state.isMuted ? "Unmute" : "Mute"}>{state.isMuted || state.volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}</button>
        <input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={state.isMuted ? 0 : state.volume} onChange={(event) => onVolume(Number(event.target.value))} className="hidden h-1 w-20 accent-red-500 sm:block" />
        <span className="ml-1 text-xs tabular-nums text-white/80">{formatTime(state.currentTime)} / {formatTime(state.duration)}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setMenu(menu === "settings" ? null : "settings")} className="rounded p-2 hover:bg-white/15" aria-label="Settings" aria-expanded={menu === "settings"}><Settings size={19} /></button>
        <button type="button" onClick={onPiP} className="hidden rounded p-2 hover:bg-white/15 md:block" aria-label="Picture in picture"><PictureInPicture2 size={19} /></button>
        <button type="button" onClick={onCast} className={`rounded p-2 hover:bg-white/15 ${isCasting ? "text-red-400" : ""}`} aria-label={isCasting ? "Stop casting" : "Cast video"}><Cast size={19} /></button>
        <button type="button" onClick={onFullscreen} className="rounded p-2 hover:bg-white/15" aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>{isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}</button>
      </div>
      {menu === "settings" && <div className="absolute right-3 bottom-14 min-w-44 rounded-lg border border-white/15 bg-black/95 p-1 text-sm shadow-xl sm:right-4">
        <button type="button" onClick={() => setMenu("quality")} className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10">Quality <span>{currentLevel < 0 ? "Auto" : levels.find((level) => level.index === currentLevel)?.label}</span></button>
        <button type="button" onClick={() => setMenu("speed")} className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10">Playback speed <span>{state.playbackRate}x</span></button>
        <button type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-white/50" disabled><Captions size={15} /> Captions unavailable</button>
      </div>}
      {menu === "quality" && <ChoiceMenu title="Quality" options={[{ label: "Auto", value: -1 }, ...levels.map((level) => ({ label: level.label, value: level.index }))]} selected={currentLevel} onSelect={(value) => { onQuality(value); setMenu(null); }} onBack={() => setMenu("settings")} />}
      {menu === "speed" && <ChoiceMenu title="Playback speed" options={rates.map((rate) => ({ label: `${rate}x`, value: rate }))} selected={state.playbackRate} onSelect={(value) => { onRate(value); setMenu(null); }} onBack={() => setMenu("settings")} />}
    </div>
  );
}

function ChoiceMenu({ title, options, selected, onSelect, onBack }: { title: string; options: { label: string; value: number }[]; selected: number; onSelect: (value: number) => void; onBack: () => void }) {
  return <div className="absolute right-3 bottom-14 min-w-44 rounded-lg border border-white/15 bg-black/95 p-1 text-sm shadow-xl sm:right-4"><button type="button" onClick={onBack} className="mb-1 flex w-full items-center gap-2 border-b border-white/10 px-3 py-2 text-left font-semibold"><Gauge size={15} /> {title}</button>{options.map((option) => <button type="button" key={option.value} onClick={() => onSelect(option.value)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/10">{option.label}{selected === option.value && <Check size={15} />}</button>)}</div>;
}