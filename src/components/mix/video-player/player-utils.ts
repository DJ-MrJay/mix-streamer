export const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
    : `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

export const getBufferedEnd = (video: HTMLVideoElement) => {
  if (!video.duration || !video.buffered.length) return 0;

  return Math.min(video.buffered.end(video.buffered.length - 1), video.duration);
};

export const getConnectionHint = () => {
  if (typeof navigator === "undefined") return "moderate" as const;

  const connection = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    }
  ).connection;

  if (connection?.saveData || connection?.effectiveType === "slow-2g") {
    return "slow" as const;
  }
  if (connection?.effectiveType === "4g") return "fast" as const;
  return "moderate" as const;
};