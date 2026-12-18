import "server-only";

import { cache } from "react";

import {
  getTracklistSiblingMixes,
  getTracklistsFromEntries,
  type MixTracklistIdentity,
  type TracklistEntry,
  type TracklistEntriesBySlug,
  type TracklistsBySlug,
} from "@mix/core";

import { getMixes } from "@/lib/mixes";
import { getMixRepository } from "@/lib/mix-repository";

export const getTracklistEntriesForMixes = cache(
  (mixes: MixTracklistIdentity[]): Promise<TracklistEntriesBySlug> =>
    getMixRepository().getTracklistEntriesForMixes(mixes),
);

export const getTracklistsForMixes = cache(
  async (mixes: MixTracklistIdentity[]): Promise<TracklistsBySlug> =>
    getTracklistsFromEntries(await getTracklistEntriesForMixes(mixes)),
);

export const getTracklistEntriesForMix = cache(
  async (mix: MixTracklistIdentity): Promise<TracklistEntry[]> => {
    if (!mix.slug) {
      return [];
    }

    const siblingMixes = getTracklistSiblingMixes(mix, await getMixes());
    const tracklistsBySlug = await getTracklistEntriesForMixes(siblingMixes);

    return tracklistsBySlug[mix.slug] ?? [];
  },
);
