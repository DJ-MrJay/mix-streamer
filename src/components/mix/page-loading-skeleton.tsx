import MixCardPlaceholder from "@/components/mix/mix-card-placeholder";
import Skeleton from "@/components/ui/skeleton";
import type { MixMediaType } from "@/types/mix";

function SkeletonGrid({
  mediaType = "audio",
  count = 5,
  className = "grid-cols-2 sm:grid-cols-4 xl:grid-cols-5",
}: {
  mediaType?: MixMediaType;
  count?: number;
  className?: string;
}) {
  return (
    <div className={`grid gap-4 sm:gap-6 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <MixCardPlaceholder key={index} mediaType={mediaType} />
      ))}
    </div>
  );
}

export function HomePageLoadingSkeleton() {
  return (
    <div aria-label="Loading home page" aria-busy="true">
      <section className="relative flex min-h-dvh items-end border-b border-border">
        <div className="absolute inset-0 bg-card/40" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pt-8 pb-10 md:pb-12">
          <Skeleton className="mb-3 h-4 w-28 rounded-sm" />
          <Skeleton className="mb-4 h-10 w-72 max-w-full rounded-sm md:h-14 md:w-[28rem]" />
          <Skeleton className="h-5 w-full max-w-xl rounded-sm" />
          <Skeleton className="mt-2 h-5 w-4/5 max-w-lg rounded-sm" />
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-8">
        {[0, 1, 2].map((section) => (
          <section key={section} className="space-y-4">
            <Skeleton className="h-8 w-48 max-w-full rounded-sm" />
            <SkeletonGrid count={section === 0 ? 5 : 4} />
          </section>
        ))}
      </div>
    </div>
  );
}

export function MixCollectionLoadingSkeleton({
  mediaType = "audio",
}: {
  mediaType?: MixMediaType;
}) {
  return (
    <div
      aria-label={`Loading ${mediaType} mixes`}
      aria-busy="true"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6"
    >
      <Skeleton className="h-9 w-24 rounded-sm" />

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

      <SkeletonGrid
        mediaType={mediaType}
        count={10}
        className={
          mediaType === "video"
            ? "grid-cols-1 sm:grid-cols-4 xl:grid-cols-5"
            : undefined
        }
      />
    </div>
  );
}

export function MixDetailLoadingSkeleton({
  mediaType = "audio",
}: {
  mediaType?: MixMediaType;
}) {
  const isVideo = mediaType === "video";

  return (
    <div aria-label={`Loading ${mediaType} mix`} aria-busy="true">
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-8">
          <Skeleton className="mb-6 hidden h-9 w-24 rounded-sm md:block" />

          <div className="flex flex-col items-start gap-6 md:flex-row md:items-end">
            {isVideo ? (
              <Skeleton className="aspect-video w-full rounded-none md:w-[60%] md:rounded-lg" />
            ) : (
              <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start md:block md:w-64">
                <Skeleton className="h-9 w-24 rounded-sm md:hidden" />
                <Skeleton className="aspect-square w-[60vw] max-w-[18rem] rounded-lg md:w-64" />
                <div aria-hidden="true" className="md:hidden" />
              </div>
            )}

            <div className="w-full flex-1 space-y-3">
              <Skeleton className="h-4 w-36 rounded-sm" />
              <Skeleton className="h-10 w-full max-w-xl rounded-sm md:h-14" />
              <Skeleton className="h-5 w-2/3 max-w-sm rounded-sm" />
              <Skeleton className="h-4 w-4/5 max-w-md rounded-sm" />
              <div className="flex gap-3 pt-2">
                <Skeleton className="h-10 w-28 rounded-sm" />
                <Skeleton className="h-10 w-10 rounded-sm sm:w-28" />
                <Skeleton className="h-10 w-10 rounded-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl px-4">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(300px,360px)]">
          <div className="space-y-6">
            <Skeleton className="h-5 w-40 rounded-sm" />
            <Skeleton className="h-4 w-full rounded-sm" />
            <Skeleton className="h-4 w-5/6 rounded-sm" />
            <div className="border-t border-border/60" />
            <Skeleton className="h-6 w-48 rounded-sm" />
          </div>

          <aside className="hidden space-y-4 lg:block">
            <Skeleton className="h-6 w-48 rounded-sm" />
            {[0, 1, 2].map((item) => (
              <MixCardPlaceholder
                key={item}
                mediaType={mediaType}
                smallCover
              />
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
}

export function PageLoadingSkeleton() {
  return (
    <div
      aria-label="Loading page"
      aria-busy="true"
      className="mx-auto flex min-h-[60svh] w-full max-w-7xl flex-col gap-6 px-4 py-8"
    >
      <Skeleton className="h-10 w-64 max-w-full rounded-sm" />
      <Skeleton className="h-5 w-full max-w-2xl rounded-sm" />
      <SkeletonGrid count={5} />
    </div>
  );
}
