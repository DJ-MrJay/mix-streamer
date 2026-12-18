import { sortMixesByRecency } from "../domain/mix-sort";
import {
  getTracklistShareKey,
  hasTrackTimings,
  inheritTrackTimings,
} from "../domain/tracklist-timings";
import type {
  MixMediaType,
  MixRecord,
  MixTrackRecord,
  TracklistEntry,
} from "../types/mix";

// Platforms differ in which lib declares console; @mix/core compiles without DOM or Node types.
declare const console: { error: (...args: unknown[]) => void };

export type RepositoryError = { code?: string; message?: string };

export type RepositoryResult<T> = {
  data: T | null;
  error: RepositoryError | null;
};

export interface MixesQuery
  extends PromiseLike<RepositoryResult<MixRecord[]>> {
  eq(column: "published", value: boolean): MixesQuery;
  eq(column: "slug", value: string): MixesQuery;
  eq(column: "media_type", value: MixMediaType): MixesQuery;
  maybeSingle(): PromiseLike<RepositoryResult<MixRecord>>;
}

export interface MixesTableClient {
  select(columns: "*"): MixesQuery;
}

export type MixTrackRow = Pick<
  MixTrackRecord,
  "mix_id" | "position" | "title" | "artist" | "start_time_seconds"
>;

export interface MixTracksQuery
  extends PromiseLike<RepositoryResult<MixTrackRow[]>> {
  order(
    column: "mix_id" | "position",
    options: { ascending: boolean },
  ): MixTracksQuery;
  range(from: number, to: number): PromiseLike<RepositoryResult<MixTrackRow[]>>;
}

export interface MixTracksFilter {
  in(column: "mix_id", values: string[]): MixTracksQuery;
}

export interface MixTracksTableClient {
  select(
    columns: "mix_id, position, title, artist, start_time_seconds",
  ): MixTracksFilter;
}

export interface MixRepositoryClient {
  from(table: "mixes"): MixesTableClient;
  from(table: "mix_tracks"): MixTracksTableClient;
}

export type MixRepositoryOptions = {
  fallbackTracklists?: Record<string, readonly string[]>;
};

type MixTracklistIdentity = Pick<
  MixRecord,
  "id" | "slug" | "title" | "artist"
>;

type TracklistEntriesBySlug = Record<string, TracklistEntry[]>;

const TRACKLIST_PAGE_SIZE = 1000;

const isMissingMixTracksTableError = (error: RepositoryError) =>
  error.code === "PGRST205" ||
  error.message
    ?.toLowerCase()
    .includes("could not find the table 'public.mix_tracks'");

const formatTrackString = (artist: string | null, title: string) => {
  const trimmedArtist = artist?.trim();
  const trimmedTitle = title.trim();
  return trimmedArtist ? `${trimmedArtist} - ${trimmedTitle}` : trimmedTitle;
};

const shareTracklistsByTitle = (
  mixes: readonly MixTracklistIdentity[],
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

const fetchTracklistRows = async (
  mixTracksTable: MixTracksTableClient,
  mixIds: string[],
): Promise<RepositoryResult<MixTrackRow[]>> => {
  const rows: MixTrackRow[] = [];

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

export const createMixRepository = (
  client: MixRepositoryClient,
  { fallbackTracklists = {} }: MixRepositoryOptions = {},
) => {
  const getFallbackTracklist = (slug: string | null): TracklistEntry[] =>
    (slug ? (fallbackTracklists[slug] ?? []) : []).map((label, index) => ({
      position: index + 1,
      label,
      startTimeSeconds: null,
    }));

  const getFallbackTracklistsBySlug = (mixes: MixTracklistIdentity[]) => {
    const tracklistsBySlug: TracklistEntriesBySlug = {};

    for (const mix of mixes) {
      const fallbackTracklist = getFallbackTracklist(mix.slug);

      if (mix.slug && fallbackTracklist.length) {
        tracklistsBySlug[mix.slug] = fallbackTracklist;
      }
    }

    return tracklistsBySlug;
  };

  const getMixes = async (): Promise<MixRecord[]> => {
    try {
      const { data, error } = await client
        .from("mixes")
        .select("*")
        .eq("published", true);

      if (error) {
        console.error("Error fetching mixes:", error);
        return [];
      }

      return sortMixesByRecency(data ?? []);
    } catch (error) {
      console.error("Error fetching mixes:", error);
      return [];
    }
  };

  const getMixesBySlug = async (slug: string): Promise<MixRecord[]> => {
    try {
      const { data, error } = await client
        .from("mixes")
        .select("*")
        .eq("slug", slug)
        .eq("published", true);

      if (error) {
        console.error(`Error fetching mixes for slug "${slug}":`, error);
        return [];
      }

      return sortMixesByRecency(data ?? []);
    } catch (error) {
      console.error(`Error fetching mixes for slug "${slug}":`, error);
      return [];
    }
  };

  const getMixBySlugAndMediaType = async (
    slug: string,
    mediaType: MixMediaType,
  ): Promise<MixRecord | null> => {
    try {
      const { data, error } = await client
        .from("mixes")
        .select("*")
        .eq("slug", slug)
        .eq("media_type", mediaType)
        .eq("published", true)
        .maybeSingle();

      if (error) {
        console.error(
          `Error fetching ${mediaType} mix for slug "${slug}":`,
          error,
        );
        return null;
      }

      return data ?? null;
    } catch (error) {
      console.error(
        `Error fetching ${mediaType} mix for slug "${slug}":`,
        error,
      );
      return null;
    }
  };

  const getTracklistEntriesForMixes = async (
    mixes: MixTracklistIdentity[],
  ): Promise<TracklistEntriesBySlug> => {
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
    let data: MixTrackRow[] | null;
    let error: unknown;

    try {
      ({ data, error } = await fetchTracklistRows(
        client.from("mix_tracks"),
        mixIds,
      ));
    } catch (fetchError) {
      console.error("Error fetching mix tracklists:", fetchError);
      return shareTracklistsByTitle(mixes, getFallbackTracklistsBySlug(mixes));
    }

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
        title: track.title,
        artist: track.artist,
        startTimeSeconds: track.start_time_seconds,
      });
    }

    // Fallback for mixes that have no DB rows.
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
  };

  return {
    getMixes,
    getMixesBySlug,
    getMixBySlugAndMediaType,
    getTracklistEntriesForMixes,
  };
};

export type MixRepository = ReturnType<typeof createMixRepository>;
