import Skeleton from "@/components/ui/skeleton";

type MixCardPlaceholderProps = {
  className?: string;
  mediaType?: "audio" | "video";
  smallCover?: boolean;
  compact?: boolean;
};

export default function MixCardPlaceholder({
  className = "",
  mediaType = "audio",
  smallCover = false,
  compact = false,
}: MixCardPlaceholderProps) {
  const artworkAspectClass =
    mediaType === "video" ? "aspect-video" : "aspect-square";

  if (compact) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none flex w-full items-center gap-4 ${className}`}
      >
        <div
          className={`relative shrink-0 overflow-hidden rounded-sm ${
            smallCover ? "w-14 md:w-20" : "w-28 md:w-36"
          }`}
        >
          <div className={`relative ${artworkAspectClass} w-full`}>
            <Skeleton className="size-full rounded-sm" />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-4/5 rounded-sm" />
          <Skeleton className="h-4 w-2/3 rounded-sm" />
        </div>

        <Skeleton className="h-6 w-12 shrink-0 rounded-md" />
      </div>
    );
  }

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
