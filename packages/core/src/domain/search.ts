import Fuse, { type IFuseOptions } from "fuse.js";

import type { MixRecord, TracklistsBySlug } from "../types/mix";

import { getDisplayTrackInfo } from "./mix-display";

const collapseWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

export type SearchableMix = {
  item: MixRecord;
  searchableText: string;
};

export type MixSearchIndex = {
  fuse: Fuse<SearchableMix>;
  mixes: MixRecord[];
};

export const normalizeSearchText = (value: string) =>
  collapseWhitespace(value).toLowerCase();

export const getSearchableText = (
  mix: MixRecord,
  tracklistsBySlug: TracklistsBySlug,
) => {
  const trackInfo = getDisplayTrackInfo(mix);
  const tracklistTerms = mix.slug
    ? tracklistsBySlug[mix.slug]?.join(" ")
    : undefined;

  return [
    mix.title,
    trackInfo.title,
    mix.artist,
    trackInfo.artist,
    mix.album,
    mix.media_type ?? "audio",
    mix.genre?.join(" "),
    mix.description,
    tracklistTerms,
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .toLowerCase();
};

const MIX_SEARCH_OPTIONS: IFuseOptions<SearchableMix> = {
  keys: [
    { name: "item.title", weight: 1.4 },
    { name: "item.artist", weight: 1.2 },
    { name: "item.album", weight: 1.1 },
    { name: "item.genre", weight: 1.1 },
    { name: "item.description", weight: 0.8 },
    { name: "searchableText", weight: 1.2 },
  ],
  includeScore: true,
  includeMatches: false,
  ignoreLocation: true,
  threshold: 0.38,
  minMatchCharLength: 2,
  shouldSort: true,
};

export const createMixSearchIndex = (
  mixes: MixRecord[],
  tracklistsBySlug: TracklistsBySlug,
): MixSearchIndex => {
  const searchableMixes = mixes.map((mix) => ({
    item: mix,
    searchableText: getSearchableText(mix, tracklistsBySlug),
  }));

  return {
    fuse: new Fuse(searchableMixes, MIX_SEARCH_OPTIONS),
    mixes,
  };
};

export const searchMixes = (index: MixSearchIndex, query: string) => {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return index.mixes;
  }

  return index.fuse.search(normalizedQuery).map((result) => result.item.item);
};
