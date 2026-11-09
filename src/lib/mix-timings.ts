import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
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

export const getTimingEditorTracks = async (
  mixId: string,
): Promise<TimingEditorTrack[]> => {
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

export const saveMixTrackTimings = async (
  mixId: string,
  updates: TimingUpdate[],
) => {
  const admin = getAdmin();
  const results = await Promise.all(
    updates.map(({ position, startTimeSeconds }) =>
      admin
        .from("mix_tracks")
        .update({ start_time_seconds: startTimeSeconds })
        .eq("mix_id", mixId)
        .eq("position", position),
    ),
  );
  const failure = results.find((result) => result.error);

  if (failure?.error) {
    throw new Error(failure.error.message);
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
