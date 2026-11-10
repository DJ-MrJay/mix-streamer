import "server-only";

import { cache } from "react";

import { TRACKLISTS } from "@/data/tracklists";
import { getMixes } from "@/lib/mixes";
import { getSupabase } from "@/lib/supabase";
import {
  getTracklistShareKey,
  hasTrackTimings,
  inheritTrackTimings,
} from "@/lib/tracklist-timings";
import type {
  MixRecord,
  MixTrackRecord,
  TracklistEntry,
  TracklistsBySlug,
} from "@/types/mix";

type MixTracklistIdentity = Pick<MixRecord, "id" | "slug" | "title" | "artist">;
type MixTracklistRow = Pick<
  MixTrackRecord,
  "mix_id" | "position" | "title" | "artist" | "start_time_seconds"
>;
type TracklistQueryError = { code?: string; message: string } | null;
type TracklistQueryResult = {
  data: MixTracklistRow[] | null;
  error: TracklistQueryError;
};
type TracklistQueryBuilder = PromiseLike<TracklistQueryResult> & {
  order: (
    column: "mix_id" | "position",
    options: { ascending: boolean },
  ) => TracklistQueryBuilder;
  range: (from: number, to: number) => PromiseLike<TracklistQueryResult>;
};
type TracklistFilterBuilder = {
  in: (column: "mix_id", values: string[]) => TracklistQueryBuilder;
};
type MixTracksTableClient = {
  select: (
    columns: "mix_id, position, title, artist, start_time_seconds",
  ) => TracklistFilterBuilder;
};
type TracklistEntriesBySlug = Record<string, TracklistEntry[]>;

const isMissingMixTracksTableError = (error: {
  code?: string;
  message?: string;
}) =>
  error.code === "PGRST205" ||
  error.message
    ?.toLowerCase()
    .includes("could not find the table 'public.mix_tracks'");

const getFallbackTracklist = (slug: string | null): TracklistEntry[] =>
  (slug ? (TRACKLISTS[slug] ?? []) : []).map((label, index) => ({
    position: index + 1,
    label,
    startTimeSeconds: null,
  }));

const getFallbackTracklistsBySlug = (mixes: MixTracklistIdentity[]) => {
  const fallbackTracklists: TracklistEntriesBySlug = {};

  for (const mix of mixes) {
    const fallbackTracklist = getFallbackTracklist(mix.slug);

    if (mix.slug && fallbackTracklist.length) {
      fallbackTracklists[mix.slug] = fallbackTracklist;
    }
  }

  return fallbackTracklists;
};

const shareTracklistsByTitle = (
  mixes: MixTracklistIdentity[],
  tracklistsBySlug: TracklistEntriesBySlug,
) => {
  const mixesByTitle = new Map<string, MixTracklistIdentity[]>();

  for (const mix of mixes) {
    const shareKey = getTracklistShareKey(mix);

    if (!shareKey) {
      continue;
    }

    const titleMixes = mixesByTitle.get(shareKey) ?? [];
    titleMixes.push(mix);
    mixesByTitle.set(shareKey, titleMixes);
  }

  for (const titleMixes of mixesByTitle.values()) {
    const sharedTracklist = titleMixes
      .map((mix) => (mix.slug ? tracklistsBySlug[mix.slug] : undefined))
      .find((tracklist) => Boolean(tracklist?.length));

    if (!sharedTracklist?.length) {
      continue;
    }

    for (const mix of titleMixes) {
      if (!mix.slug || tracklistsBySlug[mix.slug]?.length) {
        continue;
      }

      tracklistsBySlug[mix.slug] = [...sharedTracklist];
    }
  }

  // Versions of the same mix share timings until one version has its own set.
  for (const titleMixes of mixesByTitle.values()) {
    const timedTracklists: TracklistEntry[][] = [];

    for (const mix of titleMixes) {
      const entries = mix.slug ? tracklistsBySlug[mix.slug] : undefined;

      if (entries?.length && hasTrackTimings(entries)) {
        timedTracklists.push(entries);
      }
    }

    if (!timedTracklists.length) {
      continue;
    }

    for (const mix of titleMixes) {
      const entries = mix.slug ? tracklistsBySlug[mix.slug] : undefined;

      if (!mix.slug || !entries?.length || hasTrackTimings(entries)) {
        continue;
      }

      tracklistsBySlug[mix.slug] = inheritTrackTimings(
        entries,
        timedTracklists,
      );
    }
  }

  return tracklistsBySlug;
};

const getTracklistSiblingMixes = async (mix: MixTracklistIdentity) => {
  const shareKey = getTracklistShareKey(mix);
  const publishedMixes = await getMixes();
  const siblingMixes = publishedMixes.filter(
    (publishedMix) => getTracklistShareKey(publishedMix) === shareKey,
  );

  if (siblingMixes.some((siblingMix) => siblingMix.id === mix.id)) {
    return siblingMixes;
  }

  return [mix, ...siblingMixes];
};

/**
 * Helper to format a track string from artist and title
 */
const formatTrackString = (artist: string | null, title: string): string => {
  const trimmedArtist = artist?.trim();
  const trimmedTitle = title.trim();
  return trimmedArtist ? `${trimmedArtist} - ${trimmedTitle}` : trimmedTitle;
};

const TRACKLIST_PAGE_SIZE = 1000;

const fetchTracklistRows = async (
  mixTracksTable: MixTracksTableClient,
  mixIds: string[],
): Promise<TracklistQueryResult> => {
  const rows: MixTracklistRow[] = [];

  // PostgREST caps responses at 1000 rows by default, which truncated
  // tracklists past position ~11 when fetching every mix at once.
  for (let from = 0; ; from += TRACKLIST_PAGE_SIZE) {
    const { data, error } = await mixTracksTable
      .select("mix_id, position, title, artist, start_time_seconds")
      .in("mix_id", mixIds)
      .order("mix_id", { ascending: true })
      .order("position", { ascending: true })
      .range(from, from + TRACKLIST_PAGE_SIZE - 1);

    if (error) {
      return { data: null, error };
    }

    rows.push(...(data ?? []));

    if (!data || data.length < TRACKLIST_PAGE_SIZE) {
      break;
    }
  }

  return { data: rows, error: null };
};

export const getTracklistEntriesForMixes = cache(
  async (mixes: MixTracklistIdentity[]): Promise<TracklistEntriesBySlug> => {
    if (!mixes.length) {
      return {};
    }

    const mixIds = mixes.map((mix) => mix.id);
    const mixSlugsById = new Map(
      mixes
        .filter((mix): mix is MixTracklistIdentity & { slug: string } =>
          Boolean(mix.slug),
        )
        .map((mix) => [mix.id, mix.slug]),
    );
    const mixTracksTable = getSupabase().from(
      "mix_tracks",
    ) as unknown as MixTracksTableClient;
    const { data, error } = await fetchTracklistRows(mixTracksTable, mixIds);

    if (error) {
      if (!isMissingMixTracksTableError(error)) {
        console.error("Error fetching mix tracklists:", error);
      }

      return shareTracklistsByTitle(mixes, getFallbackTracklistsBySlug(mixes));
    }

    const tracklistsBySlug: TracklistEntriesBySlug = {};

    for (const track of data ?? []) {
      const slug = mixSlugsById.get(track.mix_id);

      if (!slug) {
        continue;
      }

      tracklistsBySlug[slug] ??= [];
      tracklistsBySlug[slug].push({
        position: track.position,
        label: formatTrackString(track.artist, track.title),
        startTimeSeconds: track.start_time_seconds,
      });
    }

    // Fallback for mixes that have no DB rows (using static TRACKLISTS)
    for (const mix of mixes) {
      if (!mix.slug || tracklistsBySlug[mix.slug]?.length) {
        continue;
      }

      const fallbackTracklist = getFallbackTracklist(mix.slug);

      if (fallbackTracklist.length) {
        tracklistsBySlug[mix.slug] = fallbackTracklist;
      }
    }

    return shareTracklistsByTitle(mixes, tracklistsBySlug);
  },
);

export const getTracklistsForMixes = cache(
  async (mixes: MixTracklistIdentity[]): Promise<TracklistsBySlug> => {
    const tracklistsBySlug = await getTracklistEntriesForMixes(mixes);

    return Object.fromEntries(
      Object.entries(tracklistsBySlug).map(([slug, entries]) => [
        slug,
        entries.map((entry) => entry.label),
      ]),
    );
  },
);

export const getTracklistEntriesForMix = cache(
  async (mix: MixTracklistIdentity): Promise<TracklistEntry[]> => {
    if (!mix.slug) {
      return [];
    }

    const tracklistSiblingMixes = await getTracklistSiblingMixes(mix);
    const tracklistsBySlug = await getTracklistEntriesForMixes(
      tracklistSiblingMixes,
    );
    return tracklistsBySlug[mix.slug] ?? [];
  },
);
