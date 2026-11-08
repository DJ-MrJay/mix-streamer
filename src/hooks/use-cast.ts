import { useCallback, useEffect, useState, type RefObject } from "react";

type RemotePlaybackWithExtensions = RemotePlayback & {
  disconnect?: () => Promise<void>;
  cancelWatchAvailability?: (
    callback: (available: boolean) => void,
  ) => Promise<void>;
  loadMetadata?: (metadata: {
    title: string;
    artist: string;
    album: string;
    artwork: Array<{ src: string; sizes: string; type: string }>;
  }) => void;
};

type WebKitMediaElement = HTMLMediaElement & {
  webkitShowPlaybackTargetPicker?: () => void;
  webkitCurrentPlaybackTargetIsWireless?: boolean;
};

export type CastKind = "remote" | "airplay";

type CastStatus = {
  mediaKey?: string;
  isCasting: boolean;
  available: boolean;
  kind: CastKind | null;
};

const stopRemotePlayback = async (
  media: HTMLMediaElement,
  remote: RemotePlaybackWithExtensions,
) => {
  if (typeof remote.disconnect === "function") {
    await remote.disconnect();
    return;
  }

  // Chromium does not expose disconnect(). Toggling this attribute closes the
  // active presentation, which fires "disconnect" on the remote playback.
  media.disableRemotePlayback = true;
  window.setTimeout(() => {
    media.disableRemotePlayback = false;
  }, 0);
};

const getRemotePlayback = (media: HTMLMediaElement) => {
  if (!("remote" in media)) {
    return null;
  }

  const remote = media.remote as RemotePlaybackWithExtensions | undefined;
  if (
    !remote ||
    typeof remote.prompt !== "function" ||
    typeof remote.watchAvailability !== "function"
  ) {
    return null;
  }

  return remote;
};

export function useCast({
  poster,
  title,
  mediaRef,
  mediaKey,
  mediaElement,
}: {
  poster?: string | null;
  title: string;
  mediaRef: RefObject<HTMLMediaElement | null>;
  mediaKey?: string;
  mediaElement?: HTMLMediaElement | null;
}) {
  const [status, setStatus] = useState<CastStatus>({
    mediaKey,
    isCasting: false,
    available: false,
    kind: null,
  });
  const [availabilityRevision, setAvailabilityRevision] = useState(0);

  useEffect(() => {
    const media = mediaElement ?? mediaRef.current;
    if (!media) return;

    if (media.getAttribute("x-webkit-airplay") !== "allow") {
      media.setAttribute("x-webkit-airplay", "allow");
    }

    const remote = getRemotePlayback(media);
    if (remote) {
      const sync = () =>
        setStatus((current) => ({
          mediaKey,
          kind: "remote",
          isCasting: remote.state === "connected",
          available:
            current.mediaKey === mediaKey && current.kind === "remote"
              ? current.available
              : false,
        }));
      const handleAvailability = (isAvailable: boolean) => {
        setStatus({
          mediaKey,
          kind: "remote",
          isCasting: remote.state === "connected",
          available: isAvailable,
        });
      };

      sync();
      remote.addEventListener("connecting", sync);
      remote.addEventListener("connect", sync);
      remote.addEventListener("disconnect", sync);
      void remote.watchAvailability(handleAvailability).catch(() => {
        setStatus((current) =>
          current.mediaKey === mediaKey
            ? { ...current, available: false }
            : current,
        );
      });

      return () => {
        remote.removeEventListener("connecting", sync);
        remote.removeEventListener("connect", sync);
        remote.removeEventListener("disconnect", sync);
        try {
          void remote
            .cancelWatchAvailability?.(handleAvailability)
            .catch((error: unknown) => {
              if (!(error instanceof Error && error.name === "NotFoundError")) {
                console.error(
                  "Failed to cancel remote playback availability:",
                  error,
                );
              }
            });
        } catch (error) {
          if (!(error instanceof Error && error.name === "NotFoundError")) {
            console.error(
              "Failed to cancel remote playback availability:",
              error,
            );
          }
        }
        // The remote session belongs to the media element, not this hook.
        // Disconnecting here would end casting whenever the player re-renders
        // or the persistent surface remounts.
      };
    }

    const webkitMedia = media as WebKitMediaElement;
    if (typeof webkitMedia.webkitShowPlaybackTargetPicker !== "function") {
      setStatus({ mediaKey, kind: null, isCasting: false, available: false });
      return;
    }

    const syncAirPlay = () =>
      setStatus((current) => ({
        mediaKey,
        kind: "airplay",
        isCasting: webkitMedia.webkitCurrentPlaybackTargetIsWireless === true,
        // Unknown availability defaults to available: Safari only fires the
        // change event once metadata loads, so a remount with a loaded element
        // would otherwise never show the picker.
        available:
          current.mediaKey === mediaKey && current.kind === "airplay"
            ? current.available
            : true,
      }));
    const handleTargetAvailability = (event: Event) => {
      const availability = (event as Event & { availability?: string })
        .availability;
      if (availability !== "available" && availability !== "not-available") {
        return;
      }

      setStatus({
        mediaKey,
        kind: "airplay",
        isCasting: webkitMedia.webkitCurrentPlaybackTargetIsWireless === true,
        available: availability === "available",
      });
    };

    syncAirPlay();
    media.addEventListener(
      "webkitplaybacktargetavailabilitychanged",
      handleTargetAvailability,
    );
    media.addEventListener(
      "webkitcurrentplaybacktargetiswirelesschanged",
      syncAirPlay,
    );

    return () => {
      media.removeEventListener(
        "webkitplaybacktargetavailabilitychanged",
        handleTargetAvailability,
      );
      media.removeEventListener(
        "webkitcurrentplaybacktargetiswirelesschanged",
        syncAirPlay,
      );
    };
  }, [availabilityRevision, mediaElement, mediaKey, mediaRef]);

  const currentStatus =
    status.mediaKey === mediaKey
      ? status
      : { isCasting: false, available: false, kind: null };
  const isCasting = Boolean(mediaKey && currentStatus.isCasting);
  const available = Boolean(mediaKey && currentStatus.available);

  const toggleCast = useCallback(async () => {
    const media = mediaRef.current ?? mediaElement ?? null;
    if (!media) return;

    const remote = getRemotePlayback(media);
    if (remote) {
      try {
        if (remote.state === "connected") {
          await stopRemotePlayback(media, remote);
          // Stopping clears the watched availability callbacks, so re-subscribe.
          setAvailabilityRevision((revision) => revision + 1);
          return;
        }

        remote.loadMetadata?.({
          title,
          artist: "DJ Mr. Jay Mixtapes",
          album: "Mix Streamer",
          artwork: poster
            ? [{ src: poster, sizes: "512x512", type: "image/jpeg" }]
            : [],
        });
        await remote.prompt();
      } catch {
        // Casting is an optional browser capability and may be denied by the
        // user.
      }
      return;
    }

    const webkitMedia = media as WebKitMediaElement;
    if (typeof webkitMedia.webkitShowPlaybackTargetPicker === "function") {
      try {
        webkitMedia.webkitShowPlaybackTargetPicker();
      } catch {
        // The AirPlay picker is optional and can be dismissed without a
        // selection.
      }
    }
  }, [mediaElement, mediaRef, poster, title]);

  return {
    isCasting,
    isCastAvailable: available,
    castKind: currentStatus.kind,
    toggleCast,
  };
}
