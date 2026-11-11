"use client";

import MixCardPlaceholder from "@/components/mix/mix-card-placeholder";
import Skeleton from "@/components/ui/skeleton";
import { useStoredMixView } from "@/hooks/use-mix-view";
import type { MixMediaType } from "@/types/mix";

const gridClassNameByMediaType: Record<MixMediaType, string> = {
  audio: "grid-cols-2 sm:grid-cols-4 xl:grid-cols-5",
  video: "grid-cols-1 sm:grid-cols-4 xl:grid-cols-5",
};

function BackButtonSkeleton() {
  return <Skeleton className="h-5 w-5 rounded-sm sm:w-16" />;
}

function CollectionHeaderSkeleton() {
  return (
    <>
      <div>
        <BackButtonSkeleton />
      </div>

      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <Skeleton className="h-10 w-64 max-w-full rounded-sm md:h-14 md:w-96" />
          <Skeleton className="h-4 w-full max-w-2xl rounded-sm md:h-5" />
          <Skeleton className="h-4 w-3/4 max-w-xl rounded-sm md:h-5" />
        </div>
        <div className="flex shrink-0 gap-2">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </header>
    </>
  );
}

export function MixCollectionLoadingSkeleton({
  mediaType = "audio",
}: {
  mediaType?: MixMediaType;
}) {
  const view = useStoredMixView(mediaType);

  return (
    <div
      aria-label={`Loading ${mediaType} mixes`}
      aria-busy="true"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6"
    >
      <CollectionHeaderSkeleton />

      {view === "grid" ? (
        <div
          className={`grid gap-4 sm:gap-6 ${gridClassNameByMediaType[mediaType]}`}
        >
          {Array.from({ length: 10 }, (_, index) => (
            <MixCardPlaceholder key={index} mediaType={mediaType} />
          ))}
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6">
          {Array.from({ length: 8 }, (_, index) => (
            <MixCardPlaceholder
              key={index}
              mediaType={mediaType}
              compact
              smallCover={mediaType === "audio"}
            />
          ))}
        </div>
      )}
    </div>
  );
}
