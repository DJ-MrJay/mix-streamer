"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MusicNotesSimpleIcon, VideoCameraIcon } from "@phosphor-icons/react";

import LoadingSpinner from "@/components/ui/loading-spinner";
import SoundBars from "@/components/mix/sound-bars";
import { usePlayer } from "@/hooks/use-player";
import { getDisplayTrackInfo, getMixHref, type MixRecord } from "@mix/core";
import AppImage from "@/components/ui/app-image";

type AudioCardIconName = "play" | "pause";

const AUDIO_CARD_ICON_URLS: Record<AudioCardIconName, string> = {
  play: "/icons/play-custom.svg",
  pause: "/icons/pause-custom.svg",
};

function AudioCardIcon({
  name,
  size,
}: {
  name: AudioCardIconName;
  size: number;
}) {
  const iconUrl = AUDIO_CARD_ICON_URLS[name];

  return (
    <span
      aria-hidden="true"
      className="block shrink-0 bg-current"
      style={{
        width: size,
        height: size,
        maskImage: `url(${iconUrl})`,
        maskPosition: "center",
        maskRepeat: "no-repeat",
        maskSize: "contain",
        WebkitMaskImage: `url(${iconUrl})`,
        WebkitMaskPosition: "center",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
      }}
    />
  );
}

export default function MixCard({
  mix,
  disableHoverRing = false,
  showMediaBadge = false,
  compact = false,
  smallCover = false,
  squareVideoCover = false,
}: {
  mix: MixRecord;
  disableHoverRing?: boolean;
  showMediaBadge?: boolean;
  compact?: boolean;
  smallCover?: boolean;
  squareVideoCover?: boolean;
}) {
  const router = useRouter();

  const { currentTrack, setTrack, play, pause, isPlaying, isLoading } =
    usePlayer();

  const [imageError, setImageError] = useState(false);

  const isCurrentTrack = currentTrack?.id === mix.id;
  const isCurrentlyPlaying = isCurrentTrack && isPlaying;
  const isCurrentlyLoading = isCurrentTrack && isLoading;
  const trackInfo = getDisplayTrackInfo(mix);
  const mediaType = mix.media_type ?? "audio";
  const isVideo = mediaType === "video";
  const artworkAspectClass =
    isVideo && !squareVideoCover ? "aspect-video" : "aspect-square";
  const detailHref = getMixHref(mix);
  const playButtonLabel = isVideo
    ? `Watch ${trackInfo.title}`
    : isCurrentlyPlaying
      ? `Pause ${trackInfo.title}`
      : `Play ${trackInfo.title}`;

  const getGradientStyle = (id: string) => {
    const hash = id
      .split("")
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const hue1 = hash % 360;
    const hue2 = (hue1 + 40) % 360;
    return {
      backgroundImage: `linear-gradient(135deg, hsl(${hue1} 70% 44%), hsl(${hue2} 72% 34%))`,
    };
  };

  const handlePlayClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (isVideo) {
      if (detailHref) {
        const separator = detailHref.includes("?") ? "&" : "?";
        router.push(`${detailHref}${separator}autoplay=1`);
      }

      return;
    }

    if (isCurrentTrack && isPlaying) {
      pause();
    } else if (isCurrentTrack && !isPlaying) {
      await play();
    } else {
      await setTrack(
        {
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
        },
        { autoplay: true },
      );
    }
  };

  const handleCardClick = () => {
    if (!detailHref) {
      return;
    }

    router.push(detailHref);
  };

  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return null;
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours >= 1) {
      return `${hours}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const duration = formatDuration(mix.duration);

  if (compact) {
    return (
      <div
        onClick={handleCardClick}
        data-navigation-href={detailHref ?? undefined}
        className={`group mix-list-hover-halo relative flex w-full cursor-pointer items-center gap-4 rounded-sm transition-all duration-300 ${
          isCurrentTrack ? "mix-halo-current" : ""
        }`}
      >
        <div
          className={`relative overflow-hidden rounded-sm bg-card text-card-foreground flex-shrink-0 ${
            smallCover ? "w-14 md:w-20" : "w-28 md:w-36"
          }`}
        >
          <div className={`relative ${artworkAspectClass} overflow-hidden`}>
            {mix.cover_image_url && !imageError ? (
              <AppImage
                src={mix.cover_image_url}
                alt={mix.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={getGradientStyle(mix.id)}
              >
                {isVideo ? (
                  <VideoCameraIcon size={48} className="mb-2 text-white/35" />
                ) : (
                  <MusicNotesSimpleIcon
                    size={48}
                    className="mb-2 text-white/35"
                  />
                )}
              </div>
            )}

            <button
              aria-label={playButtonLabel}
              onClick={handlePlayClick}
              onPointerDown={(event) => event.stopPropagation()}
              type="button"
              className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${
                isCurrentlyLoading
                  ? "opacity-100"
                  : !isVideo && isCurrentTrack
                    ? "opacity-0 group-hover:opacity-100"
                    : "opacity-100"
              }`}
            >
              <div className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white/85 text-my-light-blue">
                {isCurrentlyLoading ? (
                  <LoadingSpinner
                    label="Loading mix"
                    className="size-[18px] text-current"
                  />
                ) : isCurrentlyPlaying && !isVideo ? (
                  <AudioCardIcon name="pause" size={18} />
                ) : (
                  <AudioCardIcon name="play" size={18} />
                )}
              </div>
            </button>

            {/* Playing bars */}
            {!isVideo && isCurrentTrack && !isCurrentlyLoading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 group-hover:opacity-0">
                <SoundBars
                  isPlaying={isPlaying}
                  className="h-4 w-auto scale-125 text-white drop-shadow-md"
                />
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-foreground">
            {detailHref ? (
              <Link
                href={detailHref}
                onClick={(event) => event.stopPropagation()}
                className="transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={trackInfo.title}
              >
                {trackInfo.title}
              </Link>
            ) : (
              <span title={trackInfo.title}>{trackInfo.title}</span>
            )}
          </h3>

          {trackInfo.artist && (
            <p className="truncate text-sm text-muted-foreground">
              {trackInfo.artist}
            </p>
          )}
        </div>

        {duration && (
          <div className="ml-2 flex-shrink-0 rounded-md bg-background/90 px-2 py-1 font-mono text-xs text-foreground">
            {duration}
          </div>
        )}
      </div>
    );
  }

  const artworkWrapperClass = `relative ${artworkAspectClass} shrink-0 overflow-hidden ${smallCover ? "mx-auto w-1/2" : "w-full"}`;

  return (
    <div
      onClick={handleCardClick}
      data-navigation-href={detailHref ?? undefined}
      className={`group relative flex h-full cursor-pointer flex-col rounded-sm transition-all duration-300 ${
        !disableHoverRing || isCurrentTrack ? "mix-card-hover-halo" : ""
      } ${isCurrentTrack ? "mix-halo-current" : ""}`}
    >
      <div className="flex h-full w-full flex-col overflow-hidden text-card-foreground rounded-sm">
        {/* Album Art */}
        <div className={artworkWrapperClass}>
          {mix.cover_image_url && !imageError ? (
            <AppImage
              src={mix.cover_image_url}
              alt={mix.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
              className="object-cover rounded-sm"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center rounded-sm"
              style={getGradientStyle(mix.id)}
            >
              {isVideo ? (
                <VideoCameraIcon size={64} className="mb-2 text-white/35" />
              ) : (
                <MusicNotesSimpleIcon
                  size={64}
                  className="mb-2 text-white/35"
                />
              )}
            </div>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 rounded-sm" />

          {/* Play button */}
          <button
            aria-label={playButtonLabel}
            onClick={handlePlayClick}
            onPointerDown={(event) => event.stopPropagation()}
            type="button"
            className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${
              isCurrentlyLoading
                ? "opacity-100"
                : !isVideo && isCurrentTrack
                  ? "opacity-0 group-hover:opacity-100"
                  : "opacity-100 md:opacity-0 md:group-hover:opacity-100"
            }`}
          >
            <div className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-white/85 text-my-light-blue shadow-2xl transition-transform md:group-hover:scale-110">
              {isCurrentlyLoading ? (
                <LoadingSpinner
                  label="Loading mix"
                  className="size-7 text-current"
                />
              ) : isCurrentlyPlaying && !isVideo ? (
                <AudioCardIcon name="pause" size={28} />
              ) : (
                <AudioCardIcon name="play" size={28} />
              )}
            </div>
          </button>

          {/* Playing bars */}
          {!isVideo && isCurrentTrack && !isCurrentlyLoading && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 group-hover:opacity-0">
              <SoundBars
                isPlaying={isPlaying}
                className="h-5 w-auto scale-200 text-white drop-shadow-md"
              />
            </div>
          )}

          {showMediaBadge ? (
            <div className="absolute top-2 right-2 rounded-full bg-background/90 px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-sm">
              {mediaType}
            </div>
          ) : null}

          {/* Duration */}
          {duration && (
            <div className="absolute right-2 bottom-2 rounded-md bg-background/90 px-2 py-1 font-mono text-xs text-foreground">
              {duration}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="py-3">
          <h3 className="truncate text-base font-semibold text-foreground">
            {detailHref ? (
              <Link
                href={detailHref}
                onClick={(event) => event.stopPropagation()}
                className="transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={trackInfo.title}
              >
                {trackInfo.title}
              </Link>
            ) : (
              <span title={trackInfo.title}>{trackInfo.title}</span>
            )}
          </h3>

          {trackInfo.artist && (
            <p className="truncate text-sm text-muted-foreground">
              {trackInfo.artist}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
