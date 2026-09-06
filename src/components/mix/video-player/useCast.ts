import { useCallback, useEffect, useState } from "react";

export function useCast({ src, poster, title, appId, videoRef }: { src: string; poster?: string | null; title: string; appId?: string; videoRef: React.RefObject<HTMLVideoElement | null> }) {
  const [isCasting, setIsCasting] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !("remote" in video)) return;
    const remote = video.remote;
    const sync = () => setIsCasting(remote.state === "connected");
    remote.addEventListener("connecting", sync);
    remote.addEventListener("connect", sync);
    remote.addEventListener("disconnect", sync);
    remote.watchAvailability?.(() => setAvailable(true)).catch(() => undefined);
    return () => {
      remote.removeEventListener("connecting", sync);
      remote.removeEventListener("connect", sync);
      remote.removeEventListener("disconnect", sync);
    };
  }, [videoRef]);

  const toggleCast = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !("remote" in video)) return;
    const remote = video.remote as RemotePlaybackWithExtensions;
    try {
      if (remote.state === "connected") {
        await remote.disconnect?.();
        return;
      }
      remote.loadMetadata?.({
        title,
        artist: "DJ Mr. Jay Mixtapes",
        album: "Mix Streamer",
        artwork: poster ? [{ src: poster, sizes: "512x512", type: "image/jpeg" }] : [],
      });
      await remote.prompt();
    } catch {
      // Casting is an optional browser capability and may be denied by the user.
    }
  }, [poster, title, videoRef]);

  void src;
  void appId;
  return { isCasting, isCastAvailable: available, toggleCast };
}

type RemotePlaybackWithExtensions = RemotePlayback & {
  disconnect?: () => Promise<void>;
  loadMetadata?: (metadata: {
    title: string;
    artist: string;
    album: string;
    artwork: Array<{ src: string; sizes: string; type: string }>;
  }) => void;
};