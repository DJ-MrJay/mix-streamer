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

export function useCast({
  poster,
  title,
  mediaRef,
  mediaKey,
}: {
  poster?: string | null;
  title: string;
  mediaRef: RefObject<HTMLMediaElement | null>;
  mediaKey?: string;
}) {
  const [isCasting, setIsCasting] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    setIsCasting(false);
    setAvailable(false);

    const media = mediaRef.current;
    if (!media || !("remote" in media)) return;
    const remote = media.remote as RemotePlaybackWithExtensions;
    if (
      typeof remote.prompt !== "function" ||
      typeof remote.watchAvailability !== "function"
    ) {
      return;
    }

    const sync = () => setIsCasting(remote.state === "connected");
    const handleAvailability = (isAvailable: boolean) => {
      setAvailable(isAvailable);
      sync();
    };

    sync();
    remote.addEventListener("connecting", sync);
    remote.addEventListener("connect", sync);
    remote.addEventListener("disconnect", sync);
    remote
      .watchAvailability(handleAvailability)
      .catch(() => setAvailable(false));

    return () => {
      remote.removeEventListener("connecting", sync);
      remote.removeEventListener("connect", sync);
      remote.removeEventListener("disconnect", sync);
      void remote.cancelWatchAvailability?.(handleAvailability);
      if (remote.state === "connected") {
        void remote.disconnect?.();
      }
    };
  }, [mediaKey, mediaRef]);

  const toggleCast = useCallback(async () => {
    const media = mediaRef.current;
    if (!media || !("remote" in media)) return;
    const remote = media.remote as RemotePlaybackWithExtensions;

    try {
      if (remote.state === "connected") {
        await remote.disconnect?.();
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
      // Casting is an optional browser capability and may be denied by the user.
    }
  }, [mediaRef, poster, title]);

  return { isCasting, isCastAvailable: available, toggleCast };
}
