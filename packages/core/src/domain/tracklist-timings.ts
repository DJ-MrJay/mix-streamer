import { getDisplayTrackInfo } from "./mix-display";
import type { TracklistEntry } from "../types/mix";

const collapseWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

export type TracklistShareIdentity = {
  title: string;
  artist: string | null;
};

export type PositionedTiming = {
  position: number;
  startTimeSeconds: number | null;
};

export const getTracklistShareKey = (mix: TracklistShareIdentity) =>
  collapseWhitespace(getDisplayTrackInfo(mix).title).toLowerCase();

export const hasTrackTimings = (timings: readonly PositionedTiming[]) =>
  timings.some((timing) => timing.startTimeSeconds !== null);

export const getTracklistEntryAtTime = (
  entries: readonly TracklistEntry[],
  currentTime: number,
): TracklistEntry | null => {
  if (!Number.isFinite(currentTime) || currentTime < 0) {
    return null;
  }

  let activeEntry: TracklistEntry | null = null;

  for (const entry of entries) {
    if (
      entry.startTimeSeconds === null ||
      entry.startTimeSeconds > currentTime
    ) {
      continue;
    }

    if (
      activeEntry === null ||
      entry.startTimeSeconds >= (activeEntry.startTimeSeconds ?? 0)
    ) {
      activeEntry = entry;
    }
  }

  return activeEntry;
};

export const getTracklistDisplayInfo = (entry: TracklistEntry) => {
  const title = entry.title?.trim();
  const artist = entry.artist?.trim();

  if (title) {
    return {
      title,
      artist: artist || null,
    };
  }

  const separatorIndex = entry.label.indexOf(" - ");

  if (separatorIndex > 0) {
    return {
      artist: entry.label.slice(0, separatorIndex).trim() || null,
      title: entry.label.slice(separatorIndex + 3).trim(),
    };
  }

  return {
    title: entry.label.trim(),
    artist: null,
  };
};

export const inheritTrackTimings = <T extends PositionedTiming>(
  target: readonly T[],
  sources: ReadonlyArray<readonly PositionedTiming[]>,
): T[] => {
  if (hasTrackTimings(target)) {
    return [...target];
  }

  const source = sources.find((candidate) => hasTrackTimings(candidate));

  if (!source) {
    return [...target];
  }

  const startTimesByPosition = new Map(
    source.map(({ position, startTimeSeconds }) => [
      position,
      startTimeSeconds,
    ]),
  );

  return target.map((entry) => {
    const startTimeSeconds = startTimesByPosition.get(entry.position);

    return startTimeSeconds == null ? entry : { ...entry, startTimeSeconds };
  });
};
