import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  getTracklistShareKey,
  hasTrackTimings,
  inheritTrackTimings,
  type PositionedTiming,
} from "@/lib/tracklist-timings";
import type { ParsedTracklistRow } from "@/lib/tracklist-timestamp";
import type { MixGenre, MixMediaType, MixTrackRecord } from "@/types/mix";

export type TimingEditorMix = {
  id: string;
  title: string;
  slug: string | null;
  artist: string | null;
  cover_image_url: string | null;
  drive_file_id: string;
  duration: number | null;
  media_type: MixMediaType | null;
  published: boolean | null;
  album: string | null;
  genre: MixGenre | null;
  year: number | null;
};

export type TimingEditorTrack = Pick<
  MixTrackRecord,
  "position" | "title" | "artist" | "start_time_seconds"
>;

export type TimingUpdate = {
  position: number;
  startTimeSeconds: number | null;
};

const TIMING_EDITOR_COLUMNS =
  "id, title, slug, artist, cover_image_url, drive_file_id, duration, media_type, published, album, genre, year";

// The hand-written Database type is incomplete for write chains, so the admin
// client is used untyped here and results are narrowed at the boundaries.
const getAdmin = () => getSupabaseAdmin() as unknown as SupabaseClient;

export const getTimingEditorMixes = async (): Promise<TimingEditorMix[]> => {
  const { data, error } = await getAdmin()
    .from("mixes")
    .select(TIMING_EDITOR_COLUMNS)
    .order("title", { ascending: true });

  if (error) {
    console.error("Error fetching mixes for the timing editor:", error);
    return [];
  }

  return (data ?? []) as TimingEditorMix[];
};

export const getTimingEditorMix = async (
  mixId: string,
): Promise<TimingEditorMix | null> => {
  const { data, error } = await getAdmin()
    .from("mixes")
    .select(TIMING_EDITOR_COLUMNS)
    .eq("id", mixId)
    .maybeSingle();

  if (error) {
    console.error(
      `Error fetching mix "${mixId}" for the timing editor:`,
      error,
    );
    return null;
  }

  return (data as TimingEditorMix | null) ?? null;
};

const fetchMixTracks = async (mixId: string): Promise<TimingEditorTrack[]> => {
  const { data, error } = await getAdmin()
    .from("mix_tracks")
    .select("position, title, artist, start_time_seconds")
    .eq("mix_id", mixId)
    .order("position", { ascending: true });

  if (error) {
    console.error(`Error fetching tracklist for mix "${mixId}":`, error);
    return [];
  }

  return (data ?? []) as TimingEditorTrack[];
};

const toPositionedTiming = ({
  position,
  start_time_seconds,
}: TimingEditorTrack): PositionedTiming => ({
  position,
  startTimeSeconds: start_time_seconds,
});

const getSiblingTracklists = async (
  mixId: string,
): Promise<TimingEditorTrack[][]> => {
  const mix = await getTimingEditorMix(mixId);
  const shareKey = mix ? getTracklistShareKey(mix) : "";

  if (!shareKey) {
    return [];
  }

  const siblingMixes = (await getTimingEditorMixes()).filter(
    (candidate) =>
      candidate.id !== mixId && getTracklistShareKey(candidate) === shareKey,
  );

  return Promise.all(siblingMixes.map(({ id }) => fetchMixTracks(id)));
};

export const getTimingEditorTracks = async (
  mixId: string,
): Promise<TimingEditorTrack[]> => {
  const tracks = await fetchMixTracks(mixId);

  if (tracks.length && hasTrackTimings(tracks.map(toPositionedTiming))) {
    return tracks;
  }

  const siblingTracklists = await getSiblingTracklists(mixId);

  if (!tracks.length) {
    // The public page shares a sibling's tracklist when this version has no
    // rows of its own, so the editor starts from the same rows.
    return (
      siblingTracklists.find(
        (siblingTracks) =>
          siblingTracks.length &&
          hasTrackTimings(siblingTracks.map(toPositionedTiming)),
      ) ??
      siblingTracklists.find((siblingTracks) => siblingTracks.length) ??
      []
    );
  }

  const inheritedTimings = inheritTrackTimings(
    tracks.map(toPositionedTiming),
    siblingTracklists.map((siblingTracks) =>
      siblingTracks.map(toPositionedTiming),
    ),
  );
  const startTimesByPosition = new Map(
    inheritedTimings.map(({ position, startTimeSeconds }) => [
      position,
      startTimeSeconds,
    ]),
  );

  return tracks.map((track) => ({
    ...track,
    start_time_seconds:
      startTimesByPosition.get(track.position) ?? track.start_time_seconds,
  }));
};

export const saveMixTrackTimings = async (
  mixId: string,
  tracks: TimingEditorTrack[],
  updates: TimingUpdate[],
) => {
  const startTimesByPosition = new Map(
    updates.map(({ position, startTimeSeconds }) => [
      position,
      startTimeSeconds,
    ]),
  );
  const admin = getAdmin();
  // Upsert so a version that only borrowed a sibling's tracklist gets its own
  // rows (and therefore its own timings) on the first save.
  const { error } = await admin.from("mix_tracks").upsert(
    tracks.map((track) => ({
      mix_id: mixId,
      position: track.position,
      title: track.title,
      artist: track.artist,
      start_time_seconds: startTimesByPosition.get(track.position) ?? null,
    })),
    { onConflict: "mix_id,position" },
  );

  if (error) {
    throw new Error(error.message);
  }
};

export const replaceMixTracklist = async (
  mixId: string,
  rows: ParsedTracklistRow[],
) => {
  const admin = getAdmin();
  const { error: upsertError } = await admin.from("mix_tracks").upsert(
    rows.map((row) => ({
      mix_id: mixId,
      position: row.position,
      title: row.title,
      artist: row.artist,
      start_time_seconds: row.startTimeSeconds,
    })),
    { onConflict: "mix_id,position" },
  );

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  const { error: deleteError } = await admin
    .from("mix_tracks")
    .delete()
    .eq("mix_id", mixId)
    .gt("position", rows.length);

  if (deleteError) {
    throw new Error(deleteError.message);
  }
};
