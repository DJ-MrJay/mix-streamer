import Skeleton from "@/components/ui/skeleton";

type MixCardPlaceholderProps = {
  className?: string;
  mediaType?: "audio" | "video";
  smallCover?: boolean;
};

export default function MixCardPlaceholder({
  className = "",
  mediaType = "audio",
  smallCover = false,
}: MixCardPlaceholderProps) {
  const artworkAspectClass =
    mediaType === "video" ? "aspect-video" : "aspect-square";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex h-full flex-col ${className}`}
    >
      <div
        className={`relative ${artworkAspectClass} shrink-0 overflow-hidden rounded-sm ${
          smallCover ? "mx-auto w-1/2" : "w-full"
        }`}
      >
        <Skeleton className="size-full rounded-sm" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Skeleton className="size-12 rounded-full bg-background/40" />
        </div>
      </div>

      <div className="space-y-2 py-3">
        <Skeleton className="h-5 w-4/5 rounded-sm" />
        <Skeleton className="h-4 w-2/3 rounded-sm" />
      </div>
    </div>
  );
}
