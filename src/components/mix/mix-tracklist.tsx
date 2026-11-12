"use client";

import { useSyncExternalStore } from "react";

import SoundBars from "@/components/mix/sound-bars";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePlayer, type PlayerTrack } from "@/hooks/use-player";
import {
  VIDEO_SEEK_REQUEST_EVENT,
  type VideoSeekRequestDetail,
} from "@/lib/playback-coordination";
import { formatTimestamp } from "@/lib/tracklist-timestamp";
import {
  getVideoPlaybackSnapshot,
  subscribeVideoPlayback,
} from "@/lib/video-playback-state";
import type { TracklistEntry } from "@mix/core";

export default function MixTracklist({
  track,
  entries,
}: {
  track: PlayerTrack;
  entries: TracklistEntry[];
}) {
  const currentTrackId = usePlayer((state) => state.currentTrack?.id ?? null);
  const currentTime = usePlayer((state) => state.currentTime);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const playFromTrack = usePlayer((state) => state.playFromTrack);
  const videoPlayback = useSyncExternalStore(
    subscribeVideoPlayback,
    getVideoPlaybackSnapshot,
    () => null,
  );
  const isVideo = track.media_type === "video";
  const currentVideoPlayback =
    isVideo && videoPlayback?.mediaId === track.id ? videoPlayback : null;
  const jumpToTrack = (seconds: number) => {
    if (isVideo) {
      window.dispatchEvent(
        new CustomEvent<VideoSeekRequestDetail>(VIDEO_SEEK_REQUEST_EVENT, {
          detail: { seconds },
        }),
      );
      return;
    }

    void playFromTrack(track, seconds);
  };
  const isCurrentMix = isVideo
    ? currentVideoPlayback !== null
    : currentTrackId === track.id;
  const playbackTime = isVideo
    ? (currentVideoPlayback?.currentTime ?? 0)
    : currentTime;
  const playbackIsPlaying = isVideo
    ? Boolean(
        currentVideoPlayback?.isPlaying &&
        !currentVideoPlayback.isBuffering &&
        !currentVideoPlayback.isMuted,
      )
    : isPlaying && !isLoading;
  const activeIndex = isCurrentMix
    ? entries.reduce(
        (active, entry, index) =>
          entry.startTimeSeconds !== null &&
          entry.startTimeSeconds <= playbackTime
            ? index
            : active,
        -1,
      )
    : -1;

  return (
    <ol className="columns-1 gap-10 space-y-1 md:columns-2">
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
                <SoundBars isPlaying={playbackIsPlaying} />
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
            {startTimeSeconds !== null ? (
              <Tooltip delayDuration={1000}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => jumpToTrack(startTimeSeconds)}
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
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
