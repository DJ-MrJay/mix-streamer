"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/admin-session";
import {
  getTimingEditorMix,
  getTimingEditorTracks,
  replaceMixTracklist,
  saveMixTrackTimings,
  type TimingEditorMix,
  type TimingEditorTrack,
  type TimingUpdate,
} from "@/lib/mix-timings";
import { parseTracklistText } from "@/lib/tracklist-timestamp";

export type TimingActionState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

export type TimingMixPayload = {
  mix: TimingEditorMix;
  tracks: TimingEditorTrack[];
};

const errorState = (message: string): TimingActionState => ({
  status: "error",
  message,
});

export async function loadTimingMixAction(
  mixId: string,
): Promise<TimingMixPayload> {
  await requireAdmin();

  const mix = await getTimingEditorMix(mixId);

  if (!mix) {
    throw new Error("Mix not found.");
  }

  return { mix, tracks: await getTimingEditorTracks(mixId) };
}

const getMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

const validateTimings = (
  payload: unknown,
  tracks: TimingEditorTrack[],
): { updates?: TimingUpdate[]; error?: string } => {
  if (!Array.isArray(payload) || !payload.length) {
    return { error: "No track rows to save." };
  }

  const knownPositions = new Set(tracks.map((track) => track.position));
  const seenPositions = new Set<number>();
  const updates: TimingUpdate[] = [];

  for (const item of payload) {
    if (!item || typeof item !== "object") {
      return { error: "Could not read the timing rows." };
    }

    const { position, startTimeSeconds } = item as Record<string, unknown>;

    if (
      typeof position !== "number" ||
      !Number.isInteger(position) ||
      !knownPositions.has(position)
    ) {
      return {
        error: "The timing rows are out of date. Reload and try again.",
      };
    }

    if (seenPositions.has(position)) {
      return { error: `Track ${position} appears more than once.` };
    }

    seenPositions.add(position);

    if (
      startTimeSeconds !== null &&
      (typeof startTimeSeconds !== "number" ||
        !Number.isFinite(startTimeSeconds) ||
        startTimeSeconds < 0)
    ) {
      return { error: `Track ${position} has an invalid start time.` };
    }

    updates.push({
      position,
      startTimeSeconds:
        startTimeSeconds === null ? null : Math.floor(startTimeSeconds),
    });
  }

  if (updates.length !== tracks.length) {
    return { error: "The timing rows are out of date. Reload and try again." };
  }

  updates.sort((left, right) => left.position - right.position);

  let previousStartTime: number | null = null;

  for (const update of updates) {
    if (update.startTimeSeconds === null) {
      continue;
    }

    if (
      previousStartTime !== null &&
      update.startTimeSeconds <= previousStartTime
    ) {
      return {
        error: `Track ${update.position} must start after the previous timed track.`,
      };
    }

    previousStartTime = update.startTimeSeconds;
  }

  return { updates };
};

export async function saveMixTrackTimingsAction(
  _previousState: TimingActionState,
  formData: FormData,
): Promise<TimingActionState> {
  await requireAdmin();

  const mixId = String(formData.get("mixId") ?? "").trim();

  if (!mixId) {
    return errorState("Missing mix.");
  }

  const tracks = await getTimingEditorTracks(mixId);

  if (!tracks.length) {
    return errorState("This mix has no tracklist yet. Paste one first.");
  }

  let payload: unknown;

  try {
    payload = JSON.parse(String(formData.get("rows") ?? "[]"));
  } catch {
    return errorState("Could not read the timing rows.");
  }

  const { updates, error } = validateTimings(payload, tracks);

  if (!updates || error) {
    return errorState(error ?? "Invalid timing rows.");
  }

  try {
    await saveMixTrackTimings(mixId, tracks, updates);
  } catch (saveError) {
    return errorState(getMessage(saveError, "Failed to save timings."));
  }

  revalidatePath("/", "layout");

  const timedCount = updates.filter(
    (update) => update.startTimeSeconds !== null,
  ).length;

  return {
    status: "success",
    message: `Saved start times for ${timedCount} of ${updates.length} tracks.`,
  };
}

export async function replaceMixTracklistAction(
  _previousState: TimingActionState,
  formData: FormData,
): Promise<TimingActionState> {
  await requireAdmin();

  const mixId = String(formData.get("mixId") ?? "").trim();
  const pastedTracklist = String(formData.get("tracklist") ?? "");

  if (!mixId) {
    return errorState("Missing mix.");
  }

  if (!pastedTracklist.trim()) {
    return errorState("Paste a tracklist first.");
  }

  const mix = await getTimingEditorMix(mixId);

  if (!mix) {
    return errorState("Mix not found.");
  }

  const { rows, errors } = parseTracklistText(pastedTracklist, mix.duration);

  if (errors.length) {
    const shownErrors = errors.slice(0, 6).join(" ");
    const extraCount = errors.length - 6;

    return errorState(
      extraCount > 0
        ? `${shownErrors} (+${extraCount} more issues)`
        : shownErrors,
    );
  }

  try {
    await replaceMixTracklist(mixId, rows);
  } catch (replaceError) {
    return errorState(
      getMessage(replaceError, "Failed to replace the tracklist."),
    );
  }

  revalidatePath("/", "layout");

  const timedCount = rows.filter((row) => row.startTimeSeconds !== null).length;
  const searchParams = new URLSearchParams({
    mix: mixId,
    v: String(Date.now()),
    replaced: String(rows.length),
    timed: String(timedCount),
  });

  redirect(`/admin?task=timings&${searchParams.toString()}`);
}
