"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AppImage from "@/components/ui/app-image";
import { useHomepageScroll } from "@/components/navigation/homepage-scroll-provider";
import { usePlayer } from "@/hooks/use-player";
import { useCast } from "@/hooks/use-cast";
import {
  getDisplayTrackInfo,
  getTracklistDisplayInfo,
  getTracklistEntryAtTime,
  getMixHref,
  type MixRecord,
  type TracklistEntriesBySlug,
} from "@mix/core";
import {
  ScreencastIcon,
  SpeedometerIcon,
  MusicNotesSimpleIcon,
  SpeakerSimpleHighIcon,
  SpeakerSimpleLowIcon,
  SpeakerSimpleSlashIcon,
  XIcon,
  CheckIcon,
  PaperPlaneTiltIcon,
} from "@phosphor-icons/react";
import LoadingSpinner from "@/components/ui/loading-spinner";

const PLAYBACK_RATES = [0.9, 0.95, 1, 1.05, 1.1];
const TRACK_INFO_INTERVAL_MS = 20_000;
const TRACK_INFO_VISIBLE_MS = 5_000;
const EMPTY_TRACKLIST_ENTRIES = [] as const;
// Below (or at) this level, show the "low" speaker icon.
const LOW_VOLUME_THRESHOLD = 0.5;

type AudioControlIconName = "play" | "pause" | "forward" | "replay";

const AUDIO_CONTROL_ICON_URLS: Record<AudioControlIconName, string> = {
  play: "/icons/play-custom.svg",
  pause: "/icons/pause-custom.svg",
  forward: "/icons/forward-10-custom.svg",
  replay: "/icons/replay-10-custom.svg",
};

function AudioControlIcon({
  name,
  size,
  className,
}: {
  name: AudioControlIconName;
  size: number;
  className?: string;
}) {
  const iconUrl = AUDIO_CONTROL_ICON_URLS[name];

  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 bg-current ${className ?? ""}`}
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

const getPlayerTrack = (mix: MixRecord) => {
  const trackInfo = getDisplayTrackInfo(mix);

  return {
    id: mix.id,
    title: trackInfo.title,
    drive_file_id: mix.drive_file_id,
    slug: mix.slug,
    media_type: mix.media_type ?? "audio",
    cover_image_url: mix.cover_image_url ?? undefined,
    artist: trackInfo.artist,
    album: mix.album ?? null,
    genre: mix.genre ?? null,
    year: mix.year ?? null,
  };
};

const shouldIgnorePlayerShortcut = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.closest("input, textarea, select, button, a, summary")) {
    return true;
  }

  const contentEditableAncestor = target.closest("[contenteditable]");
  return (
    contentEditableAncestor instanceof HTMLElement &&
    contentEditableAncestor.isContentEditable
  );
};

export default function PlayerBar({
  availableMixes = [],
  tracklistEntriesBySlug = {},
  isPageVisible = true,
}: {
  availableMixes?: MixRecord[];
  tracklistEntriesBySlug?: TracklistEntriesBySlug;
  isPageVisible?: boolean;
}) {
  const pathname = usePathname();
  const { isHomepageScrolled, shouldRevealAtTop, shouldSlideIn } =
    useHomepageScroll();
  const isHomepage = pathname === "/";
  const isPlayerVisible =
    isPageVisible &&
    (!isHomepage ||
      (shouldSlideIn && (isHomepageScrolled || shouldRevealAtTop)));
  const {
    currentTrack: persistedTrack,
    isPlaying: persistedIsPlaying,
    toggle,
    setTrack,
    seek,
    setAudioVolume,
    setAudioPlaybackRate,
    currentTime: persistedCurrentTime,
    duration: persistedDuration,
    isLoading: persistedIsLoading,
    error: persistedError,
    media,
  } = usePlayer();
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => {
    // The store reads localStorage, so hydration must reveal its state after
    // the server-compatible first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHydrated(true);
  }, []);

  // The player store restores its session from localStorage in the browser.
  // Keep the first client render aligned with the server, then reveal the
  // restored session after hydration to avoid replacing server markup.
  const currentTrack = isHydrated ? persistedTrack : null;
  const isPlaying = isHydrated && persistedIsPlaying;
  const currentTime = isHydrated ? persistedCurrentTime : 0;
  const duration = isHydrated ? persistedDuration : 0;
  const isLoading = isHydrated && persistedIsLoading;
  const error = isHydrated ? persistedError : null;
  const audio = isHydrated ? (media?.native ?? null) : null;
  const currentTrackSlug = currentTrack?.slug ?? "";
  const currentTrackEntries =
    tracklistEntriesBySlug[currentTrackSlug] ?? EMPTY_TRACKLIST_ENTRIES;
  const activeTracklistEntry = useMemo(() => {
    if (!isPlaying || !currentTrackSlug) {
      return null;
    }

    return getTracklistEntryAtTime(currentTrackEntries, currentTime);
  }, [currentTime, currentTrackEntries, currentTrackSlug, isPlaying]);
  const activeTrackInfo = useMemo(
    () =>
      activeTracklistEntry
        ? getTracklistDisplayInfo(activeTracklistEntry)
        : null,
    [activeTracklistEntry],
  );
  const [isShowingTrackInfo, setIsShowingTrackInfo] = useState(false);

  useEffect(() => {
    if (!isPlaying || !activeTrackInfo) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsShowingTrackInfo(false);
      return;
    }

    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setIsShowingTrackInfo(true);

      if (hideTimer) {
        clearTimeout(hideTimer);
      }

      hideTimer = setTimeout(() => {
        setIsShowingTrackInfo(false);
      }, TRACK_INFO_VISIBLE_MS);
    }, TRACK_INFO_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      if (hideTimer) {
        clearTimeout(hideTimer);
      }
    };
  }, [
    activeTrackInfo,
    activeTracklistEntry?.position,
    currentTrack?.id,
    isPlaying,
  ]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);
  const { isCasting, isCastAvailable, toggleCast } = useCast({
    title: currentTrack?.title ?? "DJ Mr. Jay Mix",
    poster: currentTrack?.cover_image_url,
    mediaKey: currentTrack?.id,
    mediaRef: audioRef,
  });

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const seekDragControllerRef = useRef<AbortController | null>(null);
  const hasPlayableTrack = Boolean(currentTrack && audio);

  // Abort any in-flight seek drag listeners on unmount.
  useEffect(() => {
    return () => {
      seekDragControllerRef.current?.abort();
      seekDragControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audio || !currentTrack || !availableMixes.length) {
      return;
    }

    const handleEnded = () => {
      const eligibleMixes = availableMixes.filter((mix) => {
        return (
          mix.id !== currentTrack.id &&
          (mix.media_type ?? "audio") === "audio"
        );
      });

      if (!eligibleMixes.length) {
        return;
      }

      const nextMix =
        eligibleMixes[Math.floor(Math.random() * eligibleMixes.length)];

      if (nextMix) {
        void setTrack(getPlayerTrack(nextMix), { autoplay: true });
      }
    };

    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, [audio, availableMixes, currentTrack, setTrack]);

  // Update volume when changed
  useEffect(() => {
    if (!audio) {
      return;
    }
    setAudioVolume(isMuted ? 0 : volume);
  }, [audio, currentTrack?.id, volume, isMuted, setAudioVolume]);

  useEffect(() => {
    if (!audio) {
      return;
    }
    setAudioPlaybackRate(playbackRate);
  }, [audio, playbackRate, setAudioPlaybackRate]);

  useEffect(() => {
    if (!isSpeedMenuOpen) {
      return;
    }

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!speedMenuRef.current?.contains(event.target as Node)) {
        setIsSpeedMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSpeedMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isSpeedMenuOpen]);

  // Format time (seconds to HH:MM:SS or MM:SS)
  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";

    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
        .toString()
        .padStart(2, "0")}`;
    }

    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const seekToClientX = useCallback(
    (clientX: number) => {
      if (!progressRef.current || !hasPlayableTrack || !duration) return;

      const rect = progressRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newTime = percentage * duration;

      seek(newTime);
    },
    [duration, hasPlayableTrack, seek],
  );

  const handleProgressPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!hasPlayableTrack || !duration) return;

    event.preventDefault();
    const pointerId = event.pointerId;
    const target = event.currentTarget;

    // Abort any previous drag so we don't stack listeners.
    seekDragControllerRef.current?.abort();
    const controller = new AbortController();
    seekDragControllerRef.current = controller;
    const { signal } = controller;

    target.setPointerCapture(pointerId);
    setIsSeeking(true);
    seekToClientX(event.clientX);

    const handlePointerMove = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) {
        return;
      }

      pointerEvent.preventDefault();
      seekToClientX(pointerEvent.clientX);
    };

    const stopSeeking = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) {
        return;
      }

      setIsSeeking(false);

      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }

      controller.abort();
      if (seekDragControllerRef.current === controller) {
        seekDragControllerRef.current = null;
      }
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: false,
      signal,
    });
    window.addEventListener("pointerup", stopSeeking, { signal });
    window.addEventListener("pointercancel", stopSeeking, { signal });
  };

  // Calculate progress percentage
  const progressPercentage = duration
    ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
    : 0;

  // Toggle mute
  const toggleMute = () => {
    if (!hasPlayableTrack) {
      return;
    }
    setIsMuted((muted) => !muted);
  };

  // Handle volume change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasPlayableTrack) {
      return;
    }
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handlePlaybackRateChange = (rate: number) => {
    if (!hasPlayableTrack) {
      return;
    }
    setPlaybackRate(rate);
    setIsSpeedMenuOpen(false);
  };

  const skipBy = (seconds: number) => {
    if (!hasPlayableTrack || !duration) {
      return;
    }
    seek(Math.max(0, Math.min(duration, currentTime + seconds)));
  };

  // Handle keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!currentTrack) return;

      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        shouldIgnorePlayerShortcut(event.target)
      ) {
        return;
      }

      switch (event.code) {
        case "Space":
          if (event.repeat) {
            return;
          }
          event.preventDefault();
          void toggle();
          break;
        case "ArrowLeft":
          if (!hasPlayableTrack || !duration) {
            return;
          }
          event.preventDefault();
          seek(Math.max(0, currentTime - 5));
          break;
        case "ArrowRight":
          if (!hasPlayableTrack || !duration) {
            return;
          }
          event.preventDefault();
          seek(Math.min(duration, currentTime + 5));
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTime, currentTrack, duration, hasPlayableTrack, seek, toggle]);

  const currentMixHref = currentTrack
    ? getMixHref({
        slug: currentTrack.slug ?? null,
        media_type: currentTrack.media_type ?? "audio",
      })
    : null;

  const mixTitle = currentTrack?.title ?? "Welcome to DJ Mr. Jay Mixes";
  const mixArtist = currentTrack?.artist ?? "Select a mix to start listening";
  const shouldShowTrackInfo = Boolean(
    isShowingTrackInfo && activeTrackInfo && isPlaying,
  );
  const displayTitle =
    shouldShowTrackInfo && activeTrackInfo ? activeTrackInfo.title : mixTitle;
  const displayArtist =
    shouldShowTrackInfo && activeTrackInfo
      ? (activeTrackInfo.artist ?? "Unknown artist")
      : mixArtist;
  const displayKey = shouldShowTrackInfo
    ? `track-${activeTracklistEntry?.position ?? "current"}`
    : "mix";
  const canLinkArtist = Boolean(
    currentTrack &&
      currentMixHref &&
      (shouldShowTrackInfo ? activeTrackInfo?.artist : currentTrack.artist),
  );

  const shareCurrentMix = async () => {
    if (!currentMixHref) return;

    const url = new URL(currentMixHref, window.location.origin).toString();
    if (navigator.share) {
      await navigator.share({ title: mixTitle, url });
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  return (
    <>
      {/* Main player bar */}
      <div
        data-player-bar
        aria-hidden={!isPlayerVisible}
        inert={!isPlayerVisible || undefined}
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transform-gpu pb-[env(safe-area-inset-bottom)] will-change-transform transition-transform duration-500 ease-out motion-reduce:transition-none ${
          isPlayerVisible ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="pointer-events-auto relative overflow-visible border-t border-border bg-background">
          {/* Progress bar - clickable */}
          <div
            ref={progressRef}
            className={`group absolute inset-x-0 top-0 z-10 h-5 touch-none ${
              hasPlayableTrack && duration
                ? "cursor-pointer"
                : "cursor-not-allowed"
            }`}
            onPointerDown={handleProgressPointerDown}
            role="slider"
            aria-label="Seek playback"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, Math.round(duration))}
            aria-valuenow={Math.round(currentTime)}
            aria-disabled={!hasPlayableTrack || !duration}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-muted">
              <div
                className="h-full rounded-r-full bg-gradient-to-r from-my-dark-blue to-my-light-blue transition-[filter] group-hover:brightness-110"
                style={{ width: `${progressPercentage}%` }}
              />
              <div
                className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground opacity-0 shadow-lg transition ${
                  isSeeking
                    ? "scale-110 opacity-100"
                    : "group-hover:scale-105 group-hover:opacity-100"
                }`}
                style={{ left: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <div className="mx-auto grid min-h-[var(--player-bar-height)] max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-3 pt-4 pb-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:px-4">
            {/* Left Column: Play (mobile), Cover (desktop), Title/Artist */}
            <div className="flex min-w-0 items-center gap-3">
              {/* Mobile-only play/pause button */}
              <button
                type="button"
                onClick={() => void toggle()}
                disabled={!hasPlayableTrack || isLoading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-foreground text-foreground transition hover:scale-105 disabled:cursor-not-allowed disabled:border-foreground/35 disabled:text-foreground/35 disabled:hover:scale-100 sm:hidden"
                aria-label={
                  hasPlayableTrack
                    ? isPlaying
                      ? "Pause playback"
                      : "Play mix"
                    : "Play mix (no audio loaded)"
                }
              >
                {isLoading ? (
                  <LoadingSpinner
                    label="Loading playback"
                    className="size-5 text-current"
                  />
                ) : isPlaying ? (
                  <AudioControlIcon name="pause" size={20} />
                ) : (
                  <AudioControlIcon name="play" size={20} className="ml-0.5" />
                )}
              </button>

              {/* Desktop Cover art */}
              {currentTrack ? (
                currentMixHref ? (
                  <Link
                    href={currentMixHref}
                    className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden bg-primary text-primary-foreground sm:flex"
                    aria-label={`Open ${currentTrack.title}`}
                  >
                    {currentTrack.cover_image_url ? (
                      <AppImage
                        src={currentTrack.cover_image_url}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <MusicNotesSimpleIcon
                        size={20}
                        className="text-primary-foreground"
                      />
                    )}
                  </Link>
                ) : (
                  <div className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden bg-primary text-primary-foreground sm:flex">
                    {currentTrack.cover_image_url ? (
                      <AppImage
                        src={currentTrack.cover_image_url}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <MusicNotesSimpleIcon
                        size={20}
                        className="text-primary-foreground"
                      />
                    )}
                  </div>
                )
              ) : (
                <div className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-border bg-muted text-muted-foreground sm:flex">
                  <MusicNotesSimpleIcon size={20} />
                </div>
              )}

              <div className="relative min-h-10 min-w-0 flex-1 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={displayKey}
                    className="min-w-0"
                    initial={{ opacity: 0, y: 7 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -7 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    {currentTrack && currentMixHref ? (
                      <Link href={currentMixHref} className="block min-w-0">
                        <h4 className="truncate text-sm font-medium text-foreground transition hover:text-foreground/85">
                          {displayTitle}
                        </h4>
                      </Link>
                    ) : (
                      <h4
                        className={`truncate text-sm font-medium ${
                          currentTrack
                            ? "text-foreground"
                            : "text-foreground/60"
                        }`}
                      >
                        {displayTitle}
                      </h4>
                    )}
                    <div className="flex items-center gap-2">
                      {canLinkArtist && currentMixHref ? (
                        <Link
                          href={currentMixHref}
                          className="min-w-0 truncate text-xs text-muted-foreground transition hover:text-foreground"
                        >
                          {displayArtist}
                        </Link>
                      ) : (
                        <p className="truncate text-xs text-muted-foreground">
                          {displayArtist}
                        </p>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Center Column: Desktop Controls (Replay, Play, Forward) */}
            <div className="hidden min-w-0 items-center justify-self-center gap-4 sm:flex">
              <button
                type="button"
                onClick={() => skipBy(-10)}
                disabled={!hasPlayableTrack || !duration}
                className="flex h-10 w-10 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Skip back 10 seconds"
              >
                <AudioControlIcon name="replay" size={24} />
              </button>

              <button
                type="button"
                onClick={() => void toggle()}
                disabled={!hasPlayableTrack || isLoading}
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-foreground bg-transparent text-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:border-foreground/35 disabled:text-foreground/35 disabled:hover:scale-100"
                aria-label={
                  hasPlayableTrack
                    ? isPlaying
                      ? "Pause playback"
                      : "Play mix"
                    : "Play mix (no audio loaded)"
                }
              >
                {isLoading ? (
                  <LoadingSpinner
                    label="Loading playback"
                    className="size-5 text-current"
                  />
                ) : isPlaying ? (
                  <AudioControlIcon name="pause" size={20} />
                ) : (
                  <AudioControlIcon name="play" size={20} className="ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skipBy(10)}
                disabled={!hasPlayableTrack || !duration}
                className="flex h-10 w-10 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Skip forward 10 seconds"
              >
                <AudioControlIcon name="forward" size={24} />
              </button>
            </div>

            {/* Right Column: Time (desktop), Volume (both), Replay/Forward (mobile), Speed (both), Cast (both) */}
            <div className="flex min-w-0 shrink-0 items-center justify-self-end gap-5">
              {/* Time - Desktop only */}
              <div
                className={`hidden shrink-0 text-sm tabular-nums sm:block ${
                  hasPlayableTrack
                    ? "text-foreground/80"
                    : "text-muted-foreground/60"
                }`}
              >
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>

              {/* Replay - Mobile only */}
              <button
                type="button"
                onClick={() => skipBy(-10)}
                disabled={!hasPlayableTrack || !duration}
                className="relative flex size-5 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 before:absolute before:-inset-2.5 before:content-[''] sm:hidden"
                aria-label="Skip back 10 seconds"
              >
                <AudioControlIcon name="replay" size={20} />
              </button>

              {/* Forward - Mobile only */}
              <button
                type="button"
                onClick={() => skipBy(10)}
                disabled={!hasPlayableTrack || !duration}
                className="relative flex size-5 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 before:absolute before:-inset-2.5 before:content-[''] sm:hidden"
                aria-label="Skip forward 10 seconds"
              >
                <AudioControlIcon name="forward" size={20} />
              </button>

              {/* Share - Mobile & Desktop */}
              <button
                type="button"
                onClick={() => void shareCurrentMix()}
                disabled={!currentMixHref}
                className="relative flex size-5 shrink-0 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 before:absolute before:-inset-2.5 before:content-[''] sm:size-6 sm:before:hidden"
                aria-label="Share mix"
              >
                <PaperPlaneTiltIcon size={24} />
              </button>

              {/* Volume */}
              <div
                className={`hidden sm:flex group/volume relative flex size-5 gap-1 shrink-0 items-center overflow-hidden rounded-sm p-0 transition-[width] duration-200 ease-out sm:size-6 ${
                  hasPlayableTrack
                    ? "sm:hover:w-[6.75rem] sm:focus-within:w-[6.75rem]"
                    : "pointer-events-none"
                }`}
              >
                <button
                  type="button"
                  onClick={toggleMute}
                  disabled={!hasPlayableTrack}
                  className="relative flex size-5 shrink-0 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 before:absolute before:-inset-2.5 before:content-[''] sm:size-6 sm:before:hidden"
                  aria-label={
                    hasPlayableTrack
                      ? isMuted || volume === 0
                        ? "Unmute"
                        : "Mute"
                      : "Mute (no audio loaded)"
                  }
                >
                  {isMuted || volume === 0 ? (
                    <SpeakerSimpleSlashIcon size={24} />
                  ) : volume <= LOW_VOLUME_THRESHOLD ? (
                    <SpeakerSimpleLowIcon size={24} />
                  ) : (
                    <SpeakerSimpleHighIcon size={24} />
                  )}
                </button>

                {/* Slider - Desktop only */}
                <div className="hidden h-full w-0 shrink-0 items-center overflow-hidden opacity-0 transition-[width,opacity] duration-200 ease-out group-hover/volume:w-20 group-hover/volume:opacity-100 group-focus-within/volume:w-20 group-focus-within/volume:opacity-100 sm:flex">
                  <input
                    aria-label="Volume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    disabled={!hasPlayableTrack}
                    className="h-0.5 w-full cursor-pointer appearance-none self-center rounded-lg disabled:cursor-not-allowed"
                    style={{
                      background: `linear-gradient(to right, var(--foreground) 0%, var(--foreground) ${
                        (isMuted ? 0 : volume) * 100
                      }%, var(--muted) ${(isMuted ? 0 : volume) * 100}%, var(--muted) 100%)`,
                    }}
                  />
                </div>
              </div>

              {/* Speed */}
              <div
                ref={speedMenuRef}
                className="relative flex size-5 shrink-0 items-center justify-center sm:size-6"
              >
                <button
                  type="button"
                  onClick={() => setIsSpeedMenuOpen((open) => !open)}
                  disabled={!hasPlayableTrack}
                  className="relative flex size-5 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 before:absolute before:-inset-2.5 before:content-[''] sm:size-6 sm:before:hidden"
                  aria-label={`Playback speed: ${playbackRate}x`}
                  aria-expanded={isSpeedMenuOpen}
                  aria-haspopup="menu"
                >
                  <SpeedometerIcon size={24} />
                </button>

                {isSpeedMenuOpen ? (
                  <div
                    className="absolute right-0 bottom-full z-50 mb-8 min-w-40 rounded-sm border border-border bg-popover/90 p-1 text-sm text-popover-foreground shadow-xl"
                    role="menu"
                    aria-label="Playback speed"
                  >
                    <p className="px-3 py-2 text-xs font-medium uppercase tracking-widest text-muted-foreground border-b border-border">
                      Playback speed
                    </p>
                    {PLAYBACK_RATES.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        role="menuitemradio"
                        aria-checked={playbackRate === rate}
                        onClick={() => handlePlaybackRateChange(rate)}
                        className="flex w-full items-center justify-between rounded-sm px-3 py-2 text-left transition"
                      >
                        <span>{rate}x</span>
                        {playbackRate === rate ? (
                          <CheckIcon
                            className="text-my-light-blue"
                            size={16}
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Cast */}
              {isCastAvailable || isCasting ? (
                <button
                  type="button"
                  onClick={() => void toggleCast()}
                  className={`relative flex size-5 items-center justify-center rounded-sm bg-transparent p-0 text-muted-foreground transition hover:bg-transparent hover:text-foreground before:absolute before:-inset-2.5 before:content-[''] sm:size-6 sm:before:hidden ${
                    isCasting
                      ? "text-destructive hover:text-destructive/80"
                      : ""
                  }`}
                  aria-label={isCasting ? "Stop casting audio" : "Cast audio"}
                >
                  <ScreencastIcon size={24} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div
          className="fixed right-4 left-4 z-50 animate-slide-up rounded-lg bg-destructive px-4 py-3 text-destructive-foreground shadow-lg"
          style={{
            bottom:
              "calc(var(--player-bar-height) + env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button
              type="button"
              onClick={() => usePlayer.setState({ error: null })}
              className="ml-4 text-destructive-foreground hover:text-destructive-foreground/80"
            >
              <XIcon size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Add CSS for animations */}
      <style jsx>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slide-up {
          animation: slideUp 0.3s ease-out;
        }

        input[type="range"] {
          -webkit-appearance: none;
          transition:
            opacity 200ms ease,
            width 200ms ease;
        }

        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--foreground);
          cursor: pointer;
        }
      `}</style>
    </>
  );
}
