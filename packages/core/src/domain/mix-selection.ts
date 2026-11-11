import type {
  MixRecord,
  MixMediaType,
  TracklistEntry,
  TracklistsBySlug,
} from "../types/mix";
import { getDisplayTrackInfo } from "./mix-display";
import { getMixMediaType } from "./mix-routes";
import { sortMixesForSimilarRecommendation } from "./mix-sort";
import { shuffleWithSeed } from "./mix-random";
import { getTracklistShareKey } from "./tracklist-timings";

export type MixDescriptionSource = Pick<
  MixRecord,
  "id" | "title" | "artist" | "description"
>;

export type MixTracklistIdentity = Pick<
  MixRecord,
  "id" | "slug" | "title" | "artist"
>;

const collapseWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const normalizeDescription = (value: string | null | undefined) =>
  collapseWhitespace(value ?? "") || null;

const getMixSharedContentKey = (mix: Pick<MixRecord, "title" | "artist">) =>
  collapseWhitespace(getDisplayTrackInfo(mix).title).toLowerCase();

export const pickMixForSlug = (mixes: readonly MixRecord[]) =>
  mixes.find((mix) => getMixMediaType(mix) === "audio") ?? mixes[0] ?? null;

export const filterMixesByMediaType = (
  mixes: readonly MixRecord[],
  mediaType: MixMediaType,
) => mixes.filter((mix) => getMixMediaType(mix) === mediaType);

export const pickSimilarMixes = (
  mix: MixRecord,
  candidates: readonly MixRecord[],
) => {
  const sameMediaCandidates = candidates.filter(
    (candidateMix) => candidateMix.id !== mix.id,
  );
  const rankedCandidates = sortMixesForSimilarRecommendation(
    sameMediaCandidates,
    mix,
  );

  return shuffleWithSeed(rankedCandidates.slice(0, 8), Math.random()).slice(
    0,
    4,
  );
};

export const findSharedMixDescription = (
  mix: MixDescriptionSource,
  publishedMixes: readonly MixRecord[],
) => {
  const ownDescription = normalizeDescription(mix.description);

  if (ownDescription) {
    return ownDescription;
  }

  const shareKey = getMixSharedContentKey(mix);
  const sharedMix = publishedMixes.find((candidateMix) => {
    if (candidateMix.id === mix.id) {
      return false;
    }

    return (
      getMixSharedContentKey(candidateMix) === shareKey &&
      Boolean(normalizeDescription(candidateMix.description))
    );
  });

  return normalizeDescription(sharedMix?.description);
};

export const getTracklistSiblingMixes = (
  mix: MixTracklistIdentity,
  publishedMixes: readonly MixTracklistIdentity[],
) => {
  const shareKey = getTracklistShareKey(mix);
  const siblingMixes = publishedMixes.filter(
    (publishedMix) => getTracklistShareKey(publishedMix) === shareKey,
  );

  if (siblingMixes.some((siblingMix) => siblingMix.id === mix.id)) {
    return siblingMixes;
  }

  return [mix, ...siblingMixes];
};

export const getTracklistsFromEntries = (
  tracklistsBySlug: Record<string, TracklistEntry[]>,
): TracklistsBySlug =>
  Object.fromEntries(
    Object.entries(tracklistsBySlug).map(([slug, entries]) => [
      slug,
      entries.map((entry) => entry.label),
    ]),
  );
