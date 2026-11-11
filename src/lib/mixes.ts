import { cache } from "react";

import {
  filterMixesByMediaType,
  findSharedMixDescription,
  pickMixForSlug,
  pickSimilarMixes,
  type MixDescriptionSource,
  type MixMediaType,
  type MixRecord,
} from "@mix/core";

import { getMixRepository } from "./mix-repository";

export const getMixes = cache(() => getMixRepository().getMixes());

export const getMixesBySlug = cache((slug: string) =>
  getMixRepository().getMixesBySlug(slug),
);

export const getMixBySlug = cache(
  async (slug: string): Promise<MixRecord | null> =>
    pickMixForSlug(await getMixesBySlug(slug)),
);

export const getMixBySlugAndMediaType = cache(
  (slug: string, mediaType: MixMediaType) =>
    getMixRepository().getMixBySlugAndMediaType(slug, mediaType),
);

export const getMixesByMediaType = cache(async (mediaType: MixMediaType) =>
  filterMixesByMediaType(await getMixes(), mediaType),
);

export const getAudioMixes = cache(() => getMixesByMediaType("audio"));

export const getVideoMixes = cache(() => getMixesByMediaType("video"));

export const getSimilarMixes = cache(
  async (mix: MixRecord, mediaType: MixMediaType) =>
    pickSimilarMixes(mix, await getMixesByMediaType(mediaType)),
);

export const getSharedMixDescription = cache(
  async (mix: MixDescriptionSource) =>
    findSharedMixDescription(mix, await getMixes()),
);
