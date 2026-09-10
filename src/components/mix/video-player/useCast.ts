import { useCast as useMediaCast } from "@/hooks/use-cast";

export function useCast({
  src,
  poster,
  title,
  videoRef,
}: {
  src: string;
  poster?: string | null;
  title: string;
  appId?: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}) {
  return useMediaCast({ poster, title, mediaKey: src, mediaRef: videoRef });
}