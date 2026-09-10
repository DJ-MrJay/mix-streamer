import { useCallback, useEffect, useRef, useState } from "react";

import type { QualityLevel, VideoElementRef } from "./types";

const HLS_MIME_TYPE = "application/vnd.apple.mpegurl";
const MIN_BITRATE = 192_000;
const MAX_RECOVERY_ATTEMPTS = 3;

export function useHls(
  videoRef: VideoElementRef,
  src: string,
  onReady: () => void,
  onError: (error: Error) => void,
  retryKey = 0,
) {
  const hlsRef = useRef<import("hls.js").default | null>(null);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);

  useEffect(() => {
    onReadyRef.current = onReady;
    onErrorRef.current = onError;
  }, [onError, onReady]);

  const setQuality = useCallback((level: number) => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (level >= 0 && hls.levels[level]?.bitrate < MIN_BITRATE) return;
    hls.currentLevel = level;
    setCurrentLevel(level);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let active = true;
    let hls: import("hls.js").default | null = null;
    let recoveryAttempts = 0;
    let recoveryTimer: ReturnType<typeof setTimeout> | null = null;

    const markReady = () => {
      if (active) onReadyRef.current();
    };
    const attachNative = () => {
      video.src = src;
      video.addEventListener("loadedmetadata", markReady, { once: true });
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) markReady();
    };

    if (!src.includes(".m3u8") || video.canPlayType(HLS_MIME_TYPE)) {
      attachNative();
      return () => {
        active = false;
        video.removeAttribute("src");
        video.load();
      };
    }

    void import("hls.js")
      .then(({ default: Hls }) => {
        if (!active) return;
        if (!Hls.isSupported()) {
          onErrorRef.current(new Error("This browser does not support HLS playback."));
          return;
        }

        hls = new Hls({
          startLevel: -1,
          capLevelToPlayerSize: true,
          minAutoBitrate: MIN_BITRATE,
          maxBufferLength: 18,
          maxMaxBufferLength: 45,
          backBufferLength: 30,
          enableWorker: true,
          lowLatencyMode: false,
        });
        hlsRef.current = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setLevels(
            hls?.levels
              .map((level, index) => ({
                index,
                height: level.height,
                width: level.width,
                bitrate: level.bitrate,
                label: level.height ? `${level.height}p` : `Level ${index + 1}`,
              }))
              .filter((level) => level.bitrate >= MIN_BITRATE) ?? [],
          );
          markReady();
        });
        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          setCurrentLevel(
            (hls?.levels[data.level]?.bitrate ?? 0) >= MIN_BITRATE
              ? data.level
              : -1,
          );
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && recoveryAttempts < MAX_RECOVERY_ATTEMPTS) {
            recoveryAttempts += 1;
            recoveryTimer = setTimeout(() => {
              if (active) hls?.startLoad();
            }, recoveryAttempts * 1000);
            return;
          }

          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && recoveryAttempts < MAX_RECOVERY_ATTEMPTS) {
            recoveryAttempts += 1;
            hls?.recoverMediaError();
            return;
          }

          onErrorRef.current(new Error(`HLS error: ${data.details}`));
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      })
      .catch(() => onErrorRef.current(new Error("Unable to load the video stream.")));

    return () => {
      active = false;
      hls?.destroy();
      if (recoveryTimer) clearTimeout(recoveryTimer);
      hlsRef.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [retryKey, src, videoRef]);

  return { levels, currentLevel, setQuality, setAutoQuality: () => setQuality(-1) };
}
