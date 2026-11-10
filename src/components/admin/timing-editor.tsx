"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePlayer } from "@/hooks/use-player";
import {
  formatTimestamp,
  formatTypedDigits,
  normalizeTimestampInput,
  parseTimestamp,
} from "@/lib/tracklist-timestamp";
import type { MixTrackRecord } from "@/types/mix";

import {
  replaceMixTracklistAction,
  saveMixTrackTimingsAction,
  type TimingActionState,
} from "@/app/(player)/admin/timings-actions";

type TimingRow = Pick<
  MixTrackRecord,
  "position" | "title" | "artist" | "start_time_seconds"
>;

const initialActionState: TimingActionState = {
  status: "idle",
  message: null,
};

function PendingButton({
  idleText,
  pendingText,
  disabled,
  className,
}: {
  idleText: string;
  pendingText: string;
  disabled?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      className={`rounded-sm ${className ?? ""}`}
    >
      {pending ? pendingText : idleText}
    </Button>
  );
}

function ActionMessage({ state }: { state: TimingActionState }) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  return (
    <p
      role="status"
      className={`text-xs ${
        state.status === "error" ? "text-destructive" : "text-muted-foreground"
      }`}
    >
      {state.message}
    </p>
  );
}

export default function TimingEditor({
  mixId,
  mixTitle,
  tracks,
}: {
  mixId: string;
  mixTitle: string;
  tracks: TimingRow[];
}) {
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      tracks.map((track) => [
        track.position,
        formatTimestamp(track.start_time_seconds),
      ]),
    ),
  );
  const [pasteValue, setPasteValue] = useState("");
  const [saveState, saveAction] = useActionState(
    saveMixTrackTimingsAction,
    initialActionState,
  );
  const [pasteState, pasteAction] = useActionState(
    replaceMixTracklistAction,
    initialActionState,
  );
  const currentTrackId = usePlayer((state) => state.currentTrack?.id ?? null);
  const currentTime = usePlayer((state) => state.currentTime);
  const isCurrentMix = currentTrackId === mixId;

  const parsedRows = tracks.map((track) => {
    const value = values[track.position] ?? "";
    const normalizedValue = normalizeTimestampInput(value);
    const startTimeSeconds = normalizedValue
      ? parseTimestamp(normalizedValue)
      : null;

    return {
      position: track.position,
      startTimeSeconds,
      isInvalid: Boolean(normalizedValue) && startTimeSeconds === null,
    };
  });
  const hasInvalidRows = parsedRows.some((row) => row.isInvalid);
  const hasEnteredTimings = Object.values(values).some(
    (value) => value.trim().length > 0,
  );
  const rowsPayload = JSON.stringify(
    parsedRows.map(({ position, startTimeSeconds }) => ({
      position,
      startTimeSeconds,
    })),
  );

  return (
    <div className="space-y-6">
      <section className="rounded-sm border border-border bg-card/80 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Start times
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Play the mix and mark where each track begins, or type a time
              directly.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isCurrentMix
                ? `Current playback position: ${formatTimestamp(currentTime)}`
                : "Start this mix in the player to use the current position."}
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            {tracks.length} track{tracks.length === 1 ? "" : "s"}
          </span>
        </div>

        <form action={saveAction} className="space-y-4">
          <input type="hidden" name="mixId" value={mixId} />
          <input type="hidden" name="rows" value={rowsPayload} />

          <ol className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {tracks.map((track) => {
              const row = parsedRows.find(
                (parsedRow) => parsedRow.position === track.position,
              );
              const isInvalid = row?.isInvalid ?? false;

              return (
                <li
                  key={track.position}
                  className="flex flex-wrap items-center gap-2 rounded-sm border border-border/60 p-2"
                >
                  <span className="w-8 text-xs text-muted-foreground/70 tabular-nums">
                    {track.position}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">
                      {track.title}
                    </p>
                    {track.artist ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {track.artist}
                      </p>
                    ) : null}
                  </div>
                  <Input
                    value={values[track.position] ?? ""}
                    onChange={(event) => {
                      const nextValue = formatTypedDigits(event.target.value);

                      setValues((current) => ({
                        ...current,
                        [track.position]: nextValue,
                      }));
                    }}
                    onBlur={() => {
                      const seconds = parseTimestamp(
                        normalizeTimestampInput(values[track.position] ?? ""),
                      );

                      if (seconds === null) {
                        return;
                      }

                      setValues((current) => ({
                        ...current,
                        [track.position]: formatTimestamp(seconds),
                      }));
                    }}
                    placeholder="mm:ss"
                    inputMode="numeric"
                    aria-label={`Start time for ${track.title}`}
                    aria-invalid={isInvalid}
                    className="w-24 rounded-sm font-mono tabular-nums"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="brand-outline-button rounded-sm"
                    disabled={!isCurrentMix}
                    onClick={() => {
                      const nextValue = formatTimestamp(currentTime);

                      setValues((current) => ({
                        ...current,
                        [track.position]: nextValue,
                      }));
                    }}
                  >
                    Use current
                  </Button>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center gap-3">
            <PendingButton
              idleText="Save timings"
              pendingText="Saving…"
              disabled={hasInvalidRows || !tracks.length}
            />
            <Button
              type="button"
              variant="ghost"
              className="rounded-sm text-muted-foreground"
              disabled={!hasEnteredTimings}
              onClick={() => setValues({})}
            >
              Clear timings
            </Button>
            {!tracks.length ? (
              <p className="text-xs text-muted-foreground">
                Paste a tracklist below to get started.
              </p>
            ) : hasInvalidRows ? (
              <p className="text-xs text-destructive">
                Fix the highlighted times before saving.
              </p>
            ) : null}
          </div>

          <ActionMessage state={saveState} />
        </form>
      </section>

      <section className="rounded-sm border border-border bg-card/80 p-4 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Paste a timestamped tracklist
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            One track per line as{" "}
            <code className="rounded bg-background/60 px-1 py-0.5">
              mm:ss Artist - Title
            </code>{" "}
            or{" "}
            <code className="rounded bg-background/60 px-1 py-0.5">
              h:mm:ss Artist - Title
            </code>
            . Lines without a timestamp are kept without a start time. This
            replaces the current tracklist for {mixTitle}.
          </p>
        </div>

        <form
          action={pasteAction}
          className="space-y-3"
          onSubmit={(event) => {
            const shouldReplace = window.confirm(
              "Replace the entire tracklist for this mix? Rows not present in the pasted text will be removed.",
            );

            if (!shouldReplace) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="mixId" value={mixId} />
          <textarea
            name="tracklist"
            value={pasteValue}
            onChange={(event) => setPasteValue(event.target.value)}
            rows={10}
            spellCheck={false}
            aria-label="Timestamped tracklist"
            placeholder={
              "00:00 Artist - Title\n04:12 Artist - Title\n08:37 Artist - Title"
            }
            className="w-full rounded-sm border border-border bg-background p-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          />
          <PendingButton
            idleText="Replace tracklist"
            pendingText="Replacing…"
            disabled={!pasteValue.trim()}
            className="w-full sm:w-auto"
          />
          <ActionMessage state={pasteState} />
        </form>
      </section>
    </div>
  );
}
