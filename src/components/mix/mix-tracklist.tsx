"use client";

import { SpeakerHighIcon } from "@phosphor-icons/react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePlayer, type PlayerTrack } from "@/hooks/use-player";
import { formatTimestamp } from "@/lib/tracklist-timestamp";
import type { TracklistEntry } from "@/types/mix";

export default function MixTracklist({
  track,
  entries,
  enableJump,
}: {
  track: PlayerTrack;
  entries: TracklistEntry[];
  enableJump: boolean;
}) {
  const currentTrackId = usePlayer((state) => state.currentTrack?.id ?? null);
  const currentTime = usePlayer((state) => state.currentTime);
  const playFromTrack = usePlayer((state) => state.playFromTrack);
  const isCurrentMix = currentTrackId === track.id;
  const activeIndex = isCurrentMix
    ? entries.reduce(
        (active, entry, index) =>
          entry.startTimeSeconds !== null &&
          entry.startTimeSeconds <= currentTime
            ? index
            : active,
        -1,
      )
    : -1;

  return (
    <ol className="columns-1 gap-10 space-y-0.5 md:columns-2">
      {entries.map((entry, index) => {
        const startTimeSeconds = entry.startTimeSeconds;
        const isActive = index === activeIndex;
        const label = (
          <>
            <span
              className={`flex w-7 shrink-0 items-center ${
                isActive ? "text-foreground" : "text-muted-foreground/70"
              }`}
            >
              {isActive ? (
                <SpeakerHighIcon aria-hidden="true" className="size-4" />
              ) : (
                `${entry.position}.`
              )}
            </span>
            <span className="min-w-0 flex-1">{entry.label}</span>
          </>
        );

        return (
          <li
            key={`${entry.position}-${entry.label}`}
            className="break-inside-avoid"
          >
            {enableJump && startTimeSeconds !== null ? (
              <Tooltip delayDuration={3000}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => void playFromTrack(track, startTimeSeconds)}
                    aria-label={`Play ${entry.label} at ${formatTimestamp(
                      startTimeSeconds,
                    )}`}
                    className={`flex min-h-7 w-full items-center gap-2 rounded-sm px-2 py-0.5 text-left text-sm transition hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                      isActive
                        ? "bg-foreground/10 text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {label}
                    <span className="shrink-0 pl-3 text-xs text-muted-foreground/70 tabular-nums">
                      {formatTimestamp(startTimeSeconds)}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>Jump to this track</TooltipContent>
              </Tooltip>
            ) : (
              <div
                className={`flex min-h-7 items-center gap-2 rounded-sm px-2 py-0.5 text-sm ${
                  isActive
                    ? "bg-foreground/10 text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {label}
                {startTimeSeconds !== null ? (
                  <span className="shrink-0 pl-3 text-xs text-muted-foreground/70 tabular-nums">
                    {formatTimestamp(startTimeSeconds)}
                  </span>
                ) : null}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
