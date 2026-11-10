import { getDisplayTrackInfo } from "@/lib/mix-display";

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
