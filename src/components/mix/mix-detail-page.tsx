import type { Metadata } from "next";

import BackButton from "@/components/navigation/back-button";
import ScrollToTop from "@/components/navigation/scroll-to-top";
import MixCard from "@/components/mix/mix-card";
import PlayButton from "@/components/mix/play-button";
import ShareButton from "@/components/mix/share-button";
import MixVersionToggle from "@/components/mix/mix-version-toggle";
import VideoPlayer from "@/components/mix/video-player";
import AppImage from "@/components/ui/app-image";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getDisplayTrackInfo } from "@/lib/mix-display";
import { getMixHref } from "@/lib/mix-routes";
import {
  getMixBySlugAndMediaType,
  getMixesBySlug,
  getSimilarMixes,
  getSharedMixDescription,
  getVideoMixes,
} from "@/lib/mixes";
import { toAbsoluteUrl } from "@/lib/site-url";
import { getTracklistForMix } from "@/lib/tracklists";
import type { MixMediaType } from "@/types/mix";
import { CloudArrowDownIcon } from "@phosphor-icons/react/ssr";

const defaultShareImage = toAbsoluteUrl("/android-chrome-512x512.png");

const getMixPageDescription = (
  title: string,
  description: string | null,
  artist: string | null,
  mediaType: MixMediaType,
) =>
  description?.trim() ||
  `${mediaType === "video" ? "Watch" : "Listen to"} ${title}${artist ? ` by ${artist}` : ""} on DJ Mr. Jay Mixtapes.`;

const formatDuration = (seconds?: number | null) => {
  if (!seconds) return null;

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s
      .toString()
      .padStart(2, "0")}`;
  }

  return `${m}:${s.toString().padStart(2, "0")}`;
};

export async function generateMixDetailMetadata({
  slug,
  mediaType,
}: {
  slug: string;
  mediaType: MixMediaType;
}): Promise<Metadata> {
  const mix = await getMixBySlugAndMediaType(slug, mediaType);

  if (!mix) {
    return {
      title: "Mix not found | DJ Mr. Jay Mixtapes",
      description: "This mix could not be found on DJ Mr. Jay Mixtapes.",
    };
  }

  const trackInfo = getDisplayTrackInfo(mix);
  const title = `${trackInfo.title} | DJ Mr. Jay Mixtapes`;
  const aboutDescription = await getSharedMixDescription(mix);
  const description = getMixPageDescription(
    trackInfo.title,
    aboutDescription,
    trackInfo.artist,
    mediaType,
  );
  const pagePath = getMixHref(mix) ?? `/${mediaType}mix/${slug}`;
  const absolutePageUrl = toAbsoluteUrl(pagePath);
  const absoluteImageUrl = mix.cover_image_url
    ? toAbsoluteUrl(mix.cover_image_url)
    : defaultShareImage;

  return {
    title,
    description,
    alternates: {
      canonical: pagePath,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: absolutePageUrl,
      siteName: "DJ Mr. Jay Mixtapes",
      images: [
        {
          url: absoluteImageUrl,
          width: 1200,
          height: 1200,
          alt: trackInfo.title,
        },
      ],
    },
    twitter: {
      card: absoluteImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: [absoluteImageUrl],
    },
  };
}

export default async function MixDetailPage({
  slug,
  mediaType,
  autoPlayVideo = false,
}: {
  slug: string;
  mediaType: MixMediaType;
  autoPlayVideo?: boolean;
}) {
  const [mix, relatedMixes, videoMixes] = await Promise.all([
    getMixBySlugAndMediaType(slug, mediaType),
    getMixesBySlug(slug),
    mediaType === "video" ? getVideoMixes() : Promise.resolve([]),
  ]);

  if (!mix) {
    return <div className="p-6 text-foreground">Mix not found</div>;
  }

  const trackInfo = getDisplayTrackInfo(mix);
  const [tracklist, aboutDescription, similarMixes] = await Promise.all([
    getTracklistForMix(mix),
    getSharedMixDescription(mix),
    getSimilarMixes(mix, mediaType),
  ]);
  const isVideo = mediaType === "video";
  const audioVersion =
    relatedMixes.find(
      (relatedMix) => (relatedMix.media_type ?? "audio") === "audio",
    ) ?? null;
  const videoVersion =
    relatedMixes.find((relatedMix) => relatedMix.media_type === "video") ??
    null;
  const audioVersionHref = audioVersion ? getMixHref(audioVersion) : null;
  const videoVersionHref = videoVersion ? getMixHref(videoVersion) : null;
  const nextVideoMixes =
    mediaType === "video"
      ? videoMixes.flatMap((candidateMix) => {
          const href = getMixHref(candidateMix);
          return candidateMix.id !== mix.id && href
            ? [href]
            : [];
        })
      : [];

  // Metadata line in the format: "Audio • 2017 • Hip-Hop/Rap • 1:20:00"
  const mediaTypeLabel = isVideo ? "Video" : "Audio";
  // If the video mix is missing year/genre, fall back to the audio version's metadata
  const fallbackYear = audioVersion?.year ?? null;
  const fallbackGenre = audioVersion?.genre?.length ? audioVersion.genre : null;
  const yearValue = mix.year ?? fallbackYear;
  const genreArray = mix.genre?.length ? mix.genre : fallbackGenre;
  const yearPart = yearValue ? `${yearValue}` : null;
  const genrePart = genreArray ? genreArray.join(", ") : null;
  const durationPart = mix.duration ? formatDuration(mix.duration) : null;
  const metadataParts = [
    mediaTypeLabel,
    yearPart,
    genrePart,
    durationPart,
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScrollToTop resetKey={`${mediaType}:${slug}`} />

      <div className="relative overflow-hidden border-b border-border">
        {!isVideo && mix.cover_image_url && (
          <div className="absolute inset-0">
            <AppImage
              src={mix.cover_image_url}
              alt=""
              fill
              sizes="100vw"
              className="scale-110 object-cover opacity-30"
            />
          </div>
        )}

        {!isVideo ? (
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/85 to-background" />
        ) : null}

        <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-8">
          <div className="mb-6 hidden md:block">
            <BackButton />
          </div>

          <div className="flex flex-col items-start gap-6 md:flex-row md:items-end">
            {isVideo ? (
              <div className="w-full md:w-[60%]">
                <div className="mb-4 flex justify-start md:hidden">
                  <BackButton />
                </div>
                <div className="-mx-4 md:mx-0">
                  <VideoPlayer
                    mixId={mix.id}
                    poster={mix.cover_image_url}
                    title={trackInfo.title}
                    autoPlay={autoPlayVideo}
                    nextMixes={nextVideoMixes}
                    className="rounded-none md:rounded-lg"
                  />
                </div>
              </div>
            ) : (
              <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start md:block md:w-64">
                <div className="flex justify-start md:hidden">
                  <BackButton />
                </div>

                {mix.cover_image_url ? (
                  <AppImage
                    src={mix.cover_image_url}
                    alt={mix.title}
                    width={640}
                    height={640}
                    preload
                    sizes="(max-width: 768px) 60vw, 256px"
                    className="aspect-square w-[60vw] max-w-[18rem] rounded-lg object-cover shadow-2xl md:w-64"
                  />
                ) : (
                  <div className="flex aspect-square w-[60vw] max-w-[18rem] items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-2xl md:w-64">
                    Cover Unavailable
                  </div>
                )}

                <div aria-hidden="true" className="md:hidden" />
              </div>
            )}

            <div className="flex-1">
              {/* <p className="mb-2 text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                DJ Mr Jay Mixes
              </p> */}

              <h1 className="mb-2 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                {trackInfo.title}
              </h1>

              {trackInfo.artist && (
                <p className="mb-2 text-base text-muted-foreground md:text-lg">
                  {trackInfo.artist}
                </p>
              )}

              {metadataParts.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                  {metadataParts.map((part, idx) => (
                    <span key={idx} className="flex items-center gap-1.5">
                      {part}
                      {idx < metadataParts.length - 1 && <span>•</span>}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {isVideo ? null : (
                  <PlayButton
                    mix={{
                      id: mix.id,
                      title: trackInfo.title,
                      drive_file_id: mix.drive_file_id,
                      slug: mix.slug,
                      media_type: mediaType,
                      cover_image_url: mix.cover_image_url ?? undefined,
                      artist: trackInfo.artist,
                      album: mix.album ?? null,
                      genre: mix.genre ?? null,
                      year: mix.year ?? null,
                    }}
                  />
                )}
                <a
                  href={`/api/stream/${mix.id}?download=1`}
                  download
                  aria-label={`Download ${trackInfo.title}`}
                  className="inline-flex items-center gap-2 rounded-sm bg-card p-2 text-sm font-medium text-foreground transition hover:bg-muted sm:px-6"
                >
                  <CloudArrowDownIcon className="size-5" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <ShareButton title={trackInfo.title} mediaType={mediaType} />
                <MixVersionToggle
                  activeMediaType={mediaType}
                  audioHref={audioVersionHref}
                  videoHref={videoVersionHref}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl px-4">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(300px,360px)]">
          <div className="flex flex-col gap-6">
            {aboutDescription && (
              <section className="p-0">
                <h2 className="mb-2 text-lg font-semibold text-foreground">
                  About this mix
                </h2>
                <p className="leading-relaxed text-muted-foreground">
                  {aboutDescription}
                </p>
              </section>
            )}

            <div className="border-t border-border/60" />

            <section className="p-0">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="tracklist" className="border-0 p-0">
                  <AccordionTrigger className="flex items-center justify-start gap-2 border-0 p-0 text-left hover:no-underline">
                    <span className="text-lg font-semibold text-foreground leading-none">
                      View tracklist
                    </span>
                    <span className="text-base text-muted-foreground leading-none">
                      {tracklist.length
                        ? `(${tracklist.length} tracks)`
                        : "(coming soon)"}
                    </span>
                  </AccordionTrigger>

                  <AccordionContent className="pt-4">
                    {tracklist.length ? (
                      <ol className="columns-1 gap-10 space-y-2 md:columns-2">
                        {tracklist.map((track, index) => (
                          <li
                            key={`${track}-${index}`}
                            className="flex break-inside-avoid rounded-md px-2 py-1 text-sm text-muted-foreground transition hover:bg-foreground/10 hover:text-foreground"
                          >
                            <span className="w-7 text-left text-muted-foreground/70">
                              {index + 1}.
                            </span>
                            <span className="min-w-0 flex-1">{track}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <div className="p-4 text-sm text-muted-foreground">
                        Tracklist will be added soon
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>
          </div>

          <aside className="hidden lg:block">
            <section className="p-0">
              <h2 className="mb-4 text-lg font-semibold text-foreground">
                {isVideo ? "Similar video mixes" : "Similar audio mixes"}
              </h2>
              <div className="space-y-3">
                {similarMixes.length ? (
                  similarMixes.map((similarMix) => (
                    <MixCard
                      key={similarMix.id}
                      mix={similarMix}
                      compact
                      smallCover
                    />
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No similar mixes found.
                  </p>
                )}
              </div>
            </section>
          </aside>
        </div>

        <section className="mt-6 p-0 lg:hidden">
          <div className="border-t border-border/60" />
          <h2 className="mb-4 mt-6 text-lg font-semibold text-foreground">
            {isVideo ? "Similar video mixes" : "Similar audio mixes"}
          </h2>
          <div className="space-y-3">
            {similarMixes.length ? (
              similarMixes.map((similarMix) => (
                <MixCard
                  key={similarMix.id}
                  mix={similarMix}
                  compact
                  smallCover
                  squareVideoCover={isVideo}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No similar mixes found.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
