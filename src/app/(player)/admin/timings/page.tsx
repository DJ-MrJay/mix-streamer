import Link from "next/link";
import { CaretDownIcon } from "@phosphor-icons/react/ssr";

import PlayButton from "@/components/mix/play-button";
import { Button } from "@/components/ui/button";
import type { PlayerTrack } from "@/hooks/use-player";
import { requireAdmin } from "@/lib/admin-session";
import { getDisplayTrackInfo } from "@/lib/mix-display";
import { getMixHref } from "@/lib/mix-routes";
import { getTimingEditorMixes, getTimingEditorTracks } from "@/lib/mix-timings";
import { formatTimestamp } from "@/lib/tracklist-timestamp";

import TimingEditor from "./timing-editor";

export const dynamic = "force-dynamic";

const getSearchParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function TimingAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const requestedMixId = getSearchParam(params.mix);
  const replacedCount = Number(getSearchParam(params.replaced) ?? 0);
  const timedCount = Number(getSearchParam(params.timed) ?? 0);
  const version = getSearchParam(params.v) ?? "";
  const mixes = await getTimingEditorMixes();
  const selectedMix =
    mixes.find((mix) => mix.id === requestedMixId) ?? mixes[0] ?? null;
  const tracks = selectedMix ? await getTimingEditorTracks(selectedMix.id) : [];
  const trackInfo = selectedMix ? getDisplayTrackInfo(selectedMix) : null;
  const playerTrack: PlayerTrack | null =
    selectedMix && trackInfo
      ? {
          id: selectedMix.id,
          title: trackInfo.title,
          drive_file_id: selectedMix.drive_file_id,
          slug: selectedMix.slug,
          media_type: selectedMix.media_type ?? "audio",
          cover_image_url: selectedMix.cover_image_url ?? undefined,
          artist: trackInfo.artist,
          album: selectedMix.album,
          genre: selectedMix.genre,
          year: selectedMix.year,
        }
      : null;
  const publicHref = selectedMix ? getMixHref(selectedMix) : null;
  const tracklistSignature = tracks
    .map((track) => `${track.position}:${track.title}:${track.artist ?? ""}`)
    .join("|");

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-[0.24em] text-muted-foreground uppercase">
            Admin
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            Track timings
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Add start times so listeners can jump to any track from the mix
            page.
          </p>
        </div>
        <Link
          href="/admin/metadata"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Metadata tools
        </Link>
      </div>

      {replacedCount > 0 ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-card/80 px-3 py-2 text-sm text-foreground"
        >
          Tracklist replaced with {replacedCount} track
          {replacedCount === 1 ? "" : "s"} ({timedCount} with start time
          {timedCount === 1 ? "" : "s"}).
        </p>
      ) : null}

      {!mixes.length || !selectedMix || !playerTrack ? (
        <p className="text-sm text-muted-foreground">
          No mixes found. Import mixes from the metadata tools first.
        </p>
      ) : (
        <>
          <form method="get" className="flex flex-wrap items-center gap-2">
            <label htmlFor="mix" className="sr-only">
              Choose a mix
            </label>
            <div className="relative min-w-0 flex-1 sm:max-w-xl">
              <select
                key={selectedMix.id}
                id="mix"
                name="mix"
                defaultValue={selectedMix.id}
                className="h-9 w-full appearance-none rounded-lg border border-border bg-background px-3 pr-9 text-sm text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {mixes.map((mix) => (
                  <option key={mix.id} value={mix.id}>
                    {mix.title} (
                    {mix.media_type === "video" ? "Video" : "Audio"}
                    {mix.published ? "" : ", unpublished"})
                  </option>
                ))}
              </select>
              <CaretDownIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
            <Button type="submit" variant="outline">
              Open mix
            </Button>
          </form>

          <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/80 p-4">
            <PlayButton mix={playerTrack} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {selectedMix.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {selectedMix.published ? "Published" : "Unpublished"}
                {selectedMix.duration
                  ? ` • ${formatTimestamp(selectedMix.duration)}`
                  : ""}
              </p>
            </div>
            {publicHref ? (
              <Link
                href={publicHref}
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                View mix
              </Link>
            ) : null}
          </section>

          <TimingEditor
            key={`${selectedMix.id}:${version}:${tracklistSignature}`}
            mixId={selectedMix.id}
            mixTitle={selectedMix.title}
            tracks={tracks}
          />
        </>
      )}
    </div>
  );
}
