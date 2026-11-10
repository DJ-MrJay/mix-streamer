"use client";

import {
  useId,
  useMemo,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import Link from "next/link";

import {
  loadTimingMixAction,
  type TimingMixPayload,
} from "@/app/(player)/admin/timings-actions";
import TimingEditor from "@/components/admin/timing-editor";
import PlayButton from "@/components/mix/play-button";
import { Button } from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/loading-spinner";
import type { PlayerTrack } from "@/hooks/use-player";
import { getDisplayTrackInfo } from "@/lib/mix-display";
import { getMixHref } from "@/lib/mix-routes";
import { formatTimestamp } from "@/lib/tracklist-timestamp";
import { cn } from "@/lib/utils";
import type { MixMediaType } from "@/types/mix";

export type TimingMixOption = {
  id: string;
  title: string;
  media_type: MixMediaType | null;
  published: boolean | null;
};

type TimingNotice = {
  replacedCount: number;
  timedCount: number;
};

const getOptionLabel = (mix: TimingMixOption) =>
  `${mix.title} (${mix.media_type === "video" ? "Video" : "Audio"}${
    mix.published ? "" : ", unpublished"
  })`;

function MixCombobox({
  mixes,
  value,
  onChange,
  disabled,
}: {
  mixes: TimingMixOption[];
  value: string;
  onChange: (mixId: string) => void;
  disabled?: boolean;
}) {
  const listboxId = useId();
  const selectedMix = mixes.find((mix) => mix.id === value) ?? null;
  const selectedLabel = selectedMix ? getOptionLabel(selectedMix) : "";
  const [query, setQuery] = useState(selectedLabel);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const filteredMixes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery || normalizedQuery === selectedLabel.toLowerCase()) {
      return mixes;
    }

    return mixes.filter((mix) =>
      mix.title.toLowerCase().includes(normalizedQuery),
    );
  }, [mixes, query, selectedLabel]);

  const activeMix = filteredMixes[activeIndex] ?? null;

  const chooseMix = (mix: TimingMixOption) => {
    onChange(mix.id);
    setQuery(getOptionLabel(mix));
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) =>
        Math.min(current + 1, filteredMixes.length - 1),
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === "Enter") {
      if (isOpen && activeMix) {
        event.preventDefault();
        chooseMix(activeMix);
      }
      return;
    }

    if (event.key === "Escape") {
      setQuery(selectedLabel);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xl">
      <input
        id="mix"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          isOpen && activeMix ? `${listboxId}-${activeIndex}` : undefined
        }
        type="text"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={query}
        onFocus={(event) => {
          setIsOpen(true);
          setActiveIndex(0);
          event.currentTarget.select();
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setQuery(selectedLabel);
          setIsOpen(false);
        }}
        className="h-9 w-full rounded-sm border border-border bg-background px-3 pr-9 text-sm text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
      <CaretDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />

      {isOpen ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Mixes"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-sm border border-border bg-background py-1 shadow-lg"
        >
          {filteredMixes.length ? (
            filteredMixes.map((mix, index) => (
              <li
                key={mix.id}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={mix.id === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseMix(mix)}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  "cursor-pointer px-3 py-2 text-sm",
                  index === activeIndex
                    ? "bg-muted text-foreground"
                    : "text-foreground",
                  mix.id === value ? "font-medium" : "font-normal",
                )}
              >
                {getOptionLabel(mix)}
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              No mixes match “{query.trim()}”.
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

export default function TimingsWorkspace({
  mixes,
  initialMix,
  initialTracks,
  initialNotice,
}: {
  mixes: TimingMixOption[];
  initialMix: TimingMixPayload["mix"];
  initialTracks: TimingMixPayload["tracks"];
  initialNotice: TimingNotice | null;
}) {
  const [selected, setSelected] = useState<TimingMixPayload>({
    mix: initialMix,
    tracks: initialTracks,
  });
  const [choice, setChoice] = useState(initialMix.id);
  const [notice, setNotice] = useState<TimingNotice | null>(initialNotice);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const trackInfo = getDisplayTrackInfo(selected.mix);
  const playerTrack: PlayerTrack = {
    id: selected.mix.id,
    title: trackInfo.title,
    drive_file_id: selected.mix.drive_file_id,
    slug: selected.mix.slug,
    media_type: selected.mix.media_type ?? "audio",
    cover_image_url: selected.mix.cover_image_url ?? undefined,
    artist: trackInfo.artist,
    album: selected.mix.album,
    genre: selected.mix.genre,
    year: selected.mix.year,
  };
  const publicHref = getMixHref(selected.mix);
  const tracklistSignature = selected.tracks
    .map((track) => `${track.position}:${track.title}:${track.artist ?? ""}`)
    .join("|");

  const handleOpen = () => {
    if (isPending) {
      return;
    }

    setError(null);

    startTransition(async () => {
      try {
        const payload = await loadTimingMixAction(choice);

        setSelected(payload);
        setNotice(null);
        window.history.replaceState(
          null,
          "",
          `/admin?${new URLSearchParams({
            task: "timings",
            mix: payload.mix.id,
          }).toString()}`,
        );
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load the mix.",
        );
      }
    });
  };

  return (
    <>
      {notice ? (
        <p
          role="status"
          className="rounded-sm border border-border bg-card/80 px-3 py-2 text-sm text-foreground"
        >
          Tracklist replaced with {notice.replacedCount} track
          {notice.replacedCount === 1 ? "" : "s"} ({notice.timedCount} with
          start time{notice.timedCount === 1 ? "" : "s"}).
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="mix" className="sr-only">
          Choose a mix
        </label>
        <MixCombobox
          mixes={mixes}
          value={choice}
          onChange={setChoice}
          disabled={isPending}
        />
        <Button
          type="button"
          variant="outline"
          className="min-w-28 rounded-sm"
          disabled={isPending}
          onClick={handleOpen}
        >
          {isPending ? (
            <>
              <LoadingSpinner label="Loading mix" className="size-4" />
              Loading
            </>
          ) : (
            "Open mix"
          )}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <section className="flex flex-wrap items-center gap-3 rounded-sm border border-border bg-card/80 p-4">
        <PlayButton mix={playerTrack} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {selected.mix.title}
          </p>
          <p className="text-xs text-muted-foreground">
            {selected.mix.published ? "Published" : "Unpublished"}
            {selected.mix.duration
              ? ` • ${formatTimestamp(selected.mix.duration)}`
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
        key={`${selected.mix.id}:${tracklistSignature}`}
        mixId={selected.mix.id}
        mixTitle={selected.mix.title}
        tracks={selected.tracks}
      />
    </>
  );
}
