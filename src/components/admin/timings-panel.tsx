import TimingsWorkspace from "@/components/admin/timings-workspace";
import { getTimingEditorMixes, getTimingEditorTracks } from "@/lib/mix-timings";

const getSearchParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function TimingsPanel({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const requestedMixId = getSearchParam(searchParams.mix);
  const replacedCount = Number(getSearchParam(searchParams.replaced) ?? 0);
  const timedCount = Number(getSearchParam(searchParams.timed) ?? 0);
  const mixes = await getTimingEditorMixes();
  const selectedMix =
    mixes.find((mix) => mix.id === requestedMixId) ?? mixes[0] ?? null;
  const tracks = selectedMix ? await getTimingEditorTracks(selectedMix.id) : [];
  const tracklistSignature = tracks
    .map((track) => `${track.position}:${track.title}:${track.artist ?? ""}`)
    .join("|");
  // The workspace keeps the open mix in client state, so remount it when the
  // server data changes (e.g. after the paste-tracklist redirect).
  const workspaceKey = selectedMix
    ? `${selectedMix.id}:${tracklistSignature}:${replacedCount}`
    : "";

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Track timings
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Add start times so listeners can jump to any track from the mix page.
          The audio and video versions share track times until one version gets
          its own; saving attaches the times to the selected version.
        </p>
      </div>

      {!mixes.length || !selectedMix ? (
        <p className="text-sm text-muted-foreground">
          No mixes found. Import mixes from the metadata tools first.
        </p>
      ) : (
        <TimingsWorkspace
          key={workspaceKey}
          mixes={mixes}
          initialMix={selectedMix}
          initialTracks={tracks}
          initialNotice={
            replacedCount > 0 ? { replacedCount, timedCount } : null
          }
        />
      )}
    </section>
  );
}
