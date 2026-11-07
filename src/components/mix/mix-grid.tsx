"use client";

import Fuse from "fuse.js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightIcon,
  MusicNotesSimpleIcon,
  MagnifyingGlassIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react";
import { useDeferredValue } from "react";

import FixedHero from "@/components/layout/fixed-hero";
import MixCard from "@/components/mix/mix-card";
import { useTopBarSearch } from "@/components/navigation/top-bar-provider";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { getHomeMixSections } from "@/lib/home-sections";
import { getDisplayTrackInfo } from "@/lib/mix-display";
import { getMixListHref } from "@/lib/mix-routes";
import type { MixRecord, TracklistsBySlug } from "@/types/mix";

const collapseWhitespace = (value: string) => value.replace(/\s+/g, " ").trim();

const normalizeSearchText = (value: string) =>
  collapseWhitespace(value).toLowerCase();

type HomeSectionCardLimits = {
  mobile?: number;
  tablet: number;
  desktop: number;
};

const homeSectionCardLimits: Partial<Record<string, HomeSectionCardLimits>> = {
  "latest-additions": { mobile: 4, tablet: 4, desktop: 5 },
  "video-mixes": { tablet: 8, desktop: 10 },
  "dj-mr-jay-picks": { tablet: 8, desktop: 10 },
  "soul-classics": { mobile: 6, tablet: 4, desktop: 5 },
  "kenya-club-bangers-by-year": { tablet: 12, desktop: 15 },
  "hip-hop-and-rnb": { mobile: 6, tablet: 8, desktop: 10 },
  tributes: { tablet: 8, desktop: 10 },
};

const getHomeSectionItemClassName = (
  index: number,
  limits?: HomeSectionCardLimits,
) => {
  if (!limits) {
    return "";
  }

  const mobileClassName =
    limits.mobile === undefined
      ? ""
      : index < limits.mobile
        ? "block"
        : "hidden";
  const tabletClassName = index < limits.tablet ? "sm:block" : "sm:hidden";
  const desktopClassName = index < limits.desktop ? "xl:block" : "xl:hidden";

  return [mobileClassName, tabletClassName, desktopClassName]
    .filter(Boolean)
    .join(" ");
};

const getSearchableText = (
  mix: MixRecord,
  tracklistsBySlug: TracklistsBySlug,
) => {
  const trackInfo = getDisplayTrackInfo(mix);
  const tracklistTerms = mix.slug
    ? tracklistsBySlug[mix.slug]?.join(" ")
    : undefined;

  return [
    mix.title,
    trackInfo.title,
    mix.artist,
    trackInfo.artist,
    mix.album,
    mix.media_type ?? "audio",
    mix.genre?.join(" "),
    mix.description,
    tracklistTerms,
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .toLowerCase();
};

const HomeHero = () => {
  return (
    <FixedHero
      image="/djmrjay-hero.jpg"
      mobileImage="/djmrjay-hero-vert.jpg"
      className="home-hero dark flex items-end"
    >
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
          The Incredible
        </p>
        <h1 className="sr-only">DJ Mr. Jay Mixtapes</h1>
        <TextGenerateEffect
          aria-hidden="true"
          className="mb-3 max-w-2xl text-3xl font-black tracking-tight text-foreground md:text-5xl"
          words="DJ Mr. Jay Mixtapes"
        />
        <p className="max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
          Curated mixes for the drive, the dance floor, and every moment that
          calls for the perfect next track.
        </p>
      </div>
    </FixedHero>
  );
};

const browseLinks = [
  {
    href: getMixListHref("audio"),
    title: "Browse all audio mixes",
    icon: MusicNotesSimpleIcon,
  },
  {
    href: getMixListHref("video"),
    title: "Browse all video mixes",
    icon: VideoCameraIcon,
  },
] as const;

export default function MixGrid({
  mixes,
  randomSeed = 0,
}: {
  mixes: MixRecord[];
  randomSeed?: number;
}) {
  const pathname = usePathname();
  const { searchValue, isSearchActive, tracklistsBySlug } = useTopBarSearch();
  const deferredSearchValue = useDeferredValue(searchValue);
  const normalizedQuery = normalizeSearchText(deferredSearchValue);
  const isSearchResultsView = Boolean(normalizedQuery);
  const isSearchView = isSearchActive || isSearchResultsView;
  const contentSpacingClass =
    isSearchView && pathname === "/" ? "pt-24 pb-8" : "py-8";

  const searchableMixes = mixes.map((mix) => ({
    item: mix,
    searchableText: getSearchableText(mix, tracklistsBySlug),
  }));

  const fuse = new Fuse(searchableMixes, {
    keys: [
      { name: "item.title", weight: 1.4 },
      { name: "item.artist", weight: 1.2 },
      { name: "item.album", weight: 1.1 },
      { name: "item.genre", weight: 1.1 },
      { name: "item.description", weight: 0.8 },
      { name: "searchableText", weight: 1.2 },
    ],
    includeScore: true,
    includeMatches: false,
    ignoreLocation: true,
    threshold: 0.38,
    minMatchCharLength: 2,
    shouldSort: true,
  });

  const filteredMixes = normalizedQuery
    ? fuse.search(normalizedQuery).map((result) => result.item.item)
    : mixes;

  const resultCountLabel = `${filteredMixes.length} mix${
    filteredMixes.length === 1 ? "" : "es"
  } found that match`;
  const homeSections = getHomeMixSections(mixes, randomSeed);

  const renderMixGrid = (items: MixRecord[]) => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 xl:grid-cols-5">
      {items.map((mix) => (
        <MixCard key={mix.id} mix={mix} showMediaBadge squareVideoCover />
      ))}
    </div>
  );

  const renderBalancedHomeGrid = (
    items: MixRecord[],
    options?: {
      className?: string;
      cardLimits?: HomeSectionCardLimits;
      disableHoverRing?: boolean;
    },
  ) => {
    return (
      <div
        className={
          options?.className ??
          "grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 xl:grid-cols-5"
        }
      >
        {items.map((mix, index) => {
          const itemClassName = getHomeSectionItemClassName(
            index,
            options?.cardLimits,
          );

          if (itemClassName) {
            return (
              <div key={mix.id} className={itemClassName}>
                <MixCard
                  mix={mix}
                  disableHoverRing={options?.disableHoverRing}
                />
              </div>
            );
          }

          return (
            <MixCard
              key={mix.id}
              mix={mix}
              disableHoverRing={options?.disableHoverRing}
            />
          );
        })}
      </div>
    );
  };

  const renderSectionMixes = (
    items: MixRecord[],
    mobileLayout: "grid" | "carousel" = "grid",
    cardLimits?: HomeSectionCardLimits,
  ) => {
    const disableHoverRing = mobileLayout === "carousel";

    if (mobileLayout !== "carousel") {
      return renderBalancedHomeGrid(items, { cardLimits });
    }

    return (
      <>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 py-2 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] sm:hidden [&::-webkit-scrollbar]:hidden">
          {items.map((mix, index) => (
            <div
              key={mix.id}
              className={`w-[60vw] max-w-[18rem] shrink-0 ${
                index === 0
                  ? "snap-start"
                  : index === items.length - 1
                    ? "snap-end"
                    : "snap-center"
              }`}
            >
              <MixCard mix={mix} disableHoverRing={disableHoverRing} />
            </div>
          ))}
        </div>
        {renderBalancedHomeGrid(items, {
          className: "hidden sm:grid sm:grid-cols-4 sm:gap-6 xl:grid-cols-5",
          cardLimits,
        })}
      </>
    );
  };

  return (
    <>
      {isSearchView ? null : <HomeHero />}

      <div
        className={`relative z-10 w-full bg-background ${
          isSearchView ? "" : "border-t border-border"
        }`}
      >
        <div
          className={`mx-auto flex w-full max-w-7xl flex-col px-4 ${contentSpacingClass}`}
        >
          {isSearchResultsView ? (
            <p className="mb-4 text-sm font-medium text-muted-foreground">
              {resultCountLabel}
            </p>
          ) : null}

          {filteredMixes.length ? (
            isSearchView ? (
              renderMixGrid(filteredMixes)
            ) : (
              <div className="space-y-12">
                {homeSections.map((section) => (
                  <section
                    key={section.id}
                    aria-labelledby={section.id}
                    className="space-y-4"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <h2
                        id={section.id}
                        className="text-2xl font-black text-foreground"
                      >
                        {section.title}
                      </h2>
                      {section.showAllHref ? (
                        <Link
                          href={section.showAllHref}
                          className="shrink-0 text-base font-semibold text-foreground no-underline transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Show all
                        </Link>
                      ) : null}
                    </div>

                    {renderSectionMixes(
                      section.mixes,
                      section.mobileLayout,
                      homeSectionCardLimits[section.id],
                    )}
                  </section>
                ))}

                <section aria-labelledby="browse-archive" className="space-y-4">
                  <h2
                    id="browse-archive"
                    className="text-2xl font-black text-foreground"
                  >
                    Browse the crates
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {browseLinks.map((link) => {
                      const Icon = link.icon;

                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="group flex items-center justify-between rounded-lg border border-border bg-card/80 px-4 py-4 text-foreground transition hover:bg-muted"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
                              <Icon className="size-5" />
                            </span>
                            <span className="truncate text-base font-semibold">
                              {link.title}
                            </span>
                          </span>
                          <ArrowRightIcon className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              </div>
            )
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl bg-card/80 px-6 text-center shadow-[0_24px_48px_rgba(0,0,0,0.18)]">
              <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <MagnifyingGlassIcon className="size-6" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                No mixes found
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Try a different title, artist, track name, genre, or keyword
                from the mix description.{" "}
                <a
                  href="https://wa.me/254735990330"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline transition-colors hover:text-foreground"
                >
                  Notify DJ Mr Jay
                </a>{" "}
                immediately if nothing works.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
