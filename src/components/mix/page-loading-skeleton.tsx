import MixCardPlaceholder from "@/components/mix/mix-card-placeholder";
import Skeleton from "@/components/ui/skeleton";
import type { MixMediaType } from "@/types/mix";

function BackButtonSkeleton() {
  return <Skeleton className="h-5 w-5 rounded-sm sm:w-16" />;
}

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
      <section className="relative flex min-h-dvh items-end">
        <div className="absolute inset-0 bg-card/40" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-transparent"
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 pt-8 pb-10 md:pb-12">
          <Skeleton className="mb-3 h-4 w-28 rounded-sm" />
          <Skeleton className="mb-4 h-10 w-72 max-w-full rounded-sm md:h-14 md:w-[28rem]" />
          <Skeleton className="h-5 w-full max-w-xl rounded-sm" />
          <Skeleton className="mt-2 h-5 w-4/5 max-w-lg rounded-sm" />
        </div>
      </section>

      <div className="relative z-10 w-full border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-8">
          {[0, 1, 2].map((section) => (
            <section key={section} className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <Skeleton className="h-8 w-48 max-w-full rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
              </div>
              <SkeletonGrid count={section === 0 ? 5 : 4} />
            </section>
          ))}

          <section className="space-y-4">
            <Skeleton className="h-8 w-56 max-w-full rounded-sm" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-[4.5rem] w-full rounded-lg" />
              <Skeleton className="h-[4.5rem] w-full rounded-lg" />
            </div>
          </section>
        </div>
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
  const similarPlaceholders = [0, 1, 2].map((item) => (
    <MixCardPlaceholder key={item} mediaType={mediaType} compact smallCover />
  ));

  return (
    <div aria-label={`Loading ${mediaType} mix`} aria-busy="true">
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-8">
          <div className="mb-6 hidden md:block">
            <BackButtonSkeleton />
          </div>

          <div className="flex flex-col items-start gap-6 md:flex-row md:items-end">
            {isVideo ? (
              <div className="w-full md:w-[60%]">
                <div className="mb-4 flex justify-start md:hidden">
                  <BackButtonSkeleton />
                </div>
                <div className="-mx-4 md:mx-0">
                  <Skeleton className="aspect-video w-full rounded-none md:rounded-lg" />
                </div>
              </div>
            ) : (
              <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start md:block md:w-64">
                <div className="flex justify-start md:hidden">
                  <BackButtonSkeleton />
                </div>
                <Skeleton className="aspect-square w-[60vw] max-w-[18rem] rounded-lg md:w-64" />
                <div aria-hidden="true" className="md:hidden" />
              </div>
            )}

            <div className="w-full flex-1 space-y-3">
              <Skeleton className="h-4 w-36 rounded-sm" />
              <Skeleton className="h-10 w-full max-w-xl rounded-sm md:h-14" />
              <Skeleton className="h-5 w-2/3 max-w-sm rounded-sm" />
              <Skeleton className="h-4 w-4/5 max-w-md rounded-sm" />
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isVideo ? null : (
                  <Skeleton className="h-9 w-9 rounded-sm sm:w-28" />
                )}
                <Skeleton className="h-9 w-9 rounded-sm sm:w-36" />
                <Skeleton className="h-9 w-9 rounded-sm sm:w-28" />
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
            {similarPlaceholders}
          </aside>
        </div>

        <section className="mt-6 lg:hidden">
          <div className="border-t border-border/60" />
          <Skeleton className="mt-6 mb-4 h-6 w-48 rounded-sm" />
          <div className="space-y-3">{similarPlaceholders}</div>
        </section>
      </div>
    </div>
  );
}

export function AdminPageLoadingSkeleton() {
  return (
    <div
      aria-label="Loading admin dashboard"
      aria-busy="true"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6"
    >
      <header>
        <Skeleton className="h-3 w-16 rounded-sm" />
        <Skeleton className="mt-2 h-8 w-40 rounded-sm" />
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="flex gap-2 pb-1 lg:flex-col lg:pb-0">
          <Skeleton className="h-[38px] w-32 shrink-0 rounded-sm lg:h-[58px] lg:w-full" />
          <Skeleton className="h-[38px] w-32 shrink-0 rounded-sm lg:h-[58px] lg:w-full" />
        </div>

        <section className="min-w-0 space-y-4">
          <div>
            <Skeleton className="h-7 w-40 rounded-sm" />
            <Skeleton className="mt-2 h-4 w-full max-w-2xl rounded-sm" />
            <Skeleton className="mt-1.5 h-4 w-4/5 max-w-xl rounded-sm" />
            <Skeleton className="mt-1.5 h-4 w-3/5 max-w-lg rounded-sm sm:hidden" />
            <Skeleton className="mt-1.5 h-4 w-1/2 max-w-md rounded-sm sm:hidden" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 min-w-0 flex-1 rounded-sm sm:max-w-xl" />
            <Skeleton className="h-8 w-28 rounded-sm" />
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-sm border border-border bg-card/80 p-4">
            <Skeleton className="size-9 shrink-0 rounded-sm sm:w-24" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-48 max-w-full rounded-sm" />
              <Skeleton className="h-3 w-32 rounded-sm" />
            </div>
            <Skeleton className="h-5 w-14 rounded-sm" />
          </div>

          <div className="space-y-6">
            <div className="rounded-sm border border-border bg-card/80 p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <Skeleton className="h-7 w-32 rounded-sm" />
                  <Skeleton className="h-3.5 w-64 max-w-full rounded-sm" />
                  <Skeleton className="h-3.5 w-56 max-w-full rounded-sm" />
                  <Skeleton className="h-3 w-40 max-w-full rounded-sm" />
                </div>
                <Skeleton className="h-3 w-10 rounded-sm" />
              </div>
              <div className="max-h-[60vh] space-y-2 overflow-hidden pr-1">
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex flex-wrap items-center gap-2 rounded-sm border border-border/60 p-2"
                  >
                    <Skeleton className="h-3 w-5 rounded-sm" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-40 max-w-full rounded-sm" />
                      <Skeleton className="h-3 w-28 max-w-full rounded-sm" />
                    </div>
                    <Skeleton className="h-9 w-24 rounded-sm" />
                    <Skeleton className="h-8 w-24 rounded-sm" />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Skeleton className="h-8 w-28 rounded-sm" />
                <Skeleton className="h-8 w-24 rounded-sm" />
              </div>
            </div>

            <div className="rounded-sm border border-border bg-card/80 p-4 sm:p-6">
              <div className="mb-4 space-y-1.5">
                <Skeleton className="h-7 w-56 rounded-sm" />
                <Skeleton className="h-3.5 w-full max-w-2xl rounded-sm" />
                <Skeleton className="h-3.5 w-3/4 max-w-xl rounded-sm" />
                <Skeleton className="h-3.5 w-1/2 max-w-md rounded-sm sm:hidden" />
              </div>
              <Skeleton className="h-56 w-full rounded-sm" />
              <Skeleton className="mt-3 h-8 w-full rounded-sm sm:w-32" />
            </div>
          </div>
        </section>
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
