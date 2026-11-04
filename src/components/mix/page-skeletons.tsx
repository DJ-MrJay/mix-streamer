import MixCardPlaceholder from "@/components/mix/mix-card-placeholder";
import Skeleton from "@/components/ui/skeleton";
import type { MixMediaType } from "@/types/mix";

const cardIndexes = Array.from({ length: 10 }, (_, index) => index);
const homeSectionIndexes = Array.from({ length: 4 }, (_, index) => index);
const homeCardIndexes = Array.from({ length: 5 }, (_, index) => index);
const videoGridColumns = "grid-cols-1 sm:grid-cols-4 xl:grid-cols-5";

function LoadingStatus({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <LoadingStatus label="Loading home page">
      <div aria-hidden="true">
        <section className="flex min-h-[100svh] items-end bg-muted/20 px-4 pt-8 pb-10 md:pb-12">
          <div className="mx-auto w-full max-w-7xl space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-72 max-w-full md:h-14 md:w-[32rem]" />
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-4 w-4/5 max-w-lg" />
          </div>
        </section>

        <div className="mx-auto flex w-full max-w-7xl flex-col space-y-12 px-4 py-8">
          {homeSectionIndexes.map((section) => (
            <section key={section} className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-7 w-48 max-w-full" />
                <Skeleton className="h-5 w-16" />
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 xl:grid-cols-5">
                {homeCardIndexes.map((card) => (
                  <MixCardPlaceholder key={`${section}-${card}`} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </LoadingStatus>
  );
}

export function MixCollectionSkeleton({
  mediaType = "audio",
}: {
  mediaType?: MixMediaType;
}) {
  const gridColumns =
    mediaType === "video"
      ? videoGridColumns
      : "grid-cols-2 sm:grid-cols-4 xl:grid-cols-5";

  return (
    <LoadingStatus
      label={`Loading ${mediaType === "video" ? "video" : "audio"} mixes`}
    >
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6"
      >
        <Skeleton className="h-9 w-24" />

        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-9 w-64 max-w-full md:h-14 md:w-80" />
            <Skeleton className="h-4 w-full max-w-2xl" />
            <Skeleton className="h-4 w-3/4 max-w-xl md:hidden" />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </header>

        <div className={`grid gap-4 sm:gap-6 ${gridColumns}`}>
          {cardIndexes.map((index) => (
            <MixCardPlaceholder key={index} mediaType={mediaType} />
          ))}
        </div>
      </div>
    </LoadingStatus>
  );
}

export function MixDetailSkeleton({
  mediaType = "audio",
}: {
  mediaType?: MixMediaType;
}) {
  const isVideo = mediaType === "video";

  return (
    <LoadingStatus label={`Loading ${isVideo ? "video" : "audio"} mix`}>
      <div aria-hidden="true" className="min-h-screen bg-background">
        <section className="border-b border-border">
          <div className="mx-auto max-w-7xl px-4 pt-8 pb-8">
            <Skeleton className="mb-6 hidden h-9 w-24 md:block" />

            <div className="flex flex-col items-start gap-6 md:flex-row md:items-end">
              {isVideo ? (
                <div className="w-full md:w-[60%]">
                  <div className="mb-4 md:hidden">
                    <Skeleton className="h-9 w-24" />
                  </div>
                  <div className="aspect-video w-full overflow-hidden rounded-sm">
                    <Skeleton className="size-full" />
                  </div>
                </div>
              ) : (
                <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start md:block md:w-64">
                  <div className="flex justify-start md:hidden">
                    <Skeleton className="h-9 w-24" />
                  </div>
                  <div className="mx-auto aspect-square w-[60vw] max-w-[18rem] overflow-hidden rounded-sm md:w-64">
                    <Skeleton className="size-full" />
                  </div>
                  <div aria-hidden="true" className="md:hidden" />
                </div>
              )}

              <div className="w-full flex-1 space-y-3">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-9 w-full max-w-xl md:h-14" />
                <Skeleton className="h-5 w-2/3 max-w-sm" />
                <Skeleton className="h-4 w-full max-w-md" />
                <div className="flex flex-wrap gap-3 pt-2">
                  {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton
                      key={index}
                      className="h-10 w-10 rounded-sm sm:w-28"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto mt-6 max-w-7xl px-4">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(300px,360px)]">
            <div className="flex flex-col gap-6">
              <section className="space-y-3">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </section>
              <div className="border-t border-border/60" />
              <section className="space-y-4">
                <Skeleton className="h-6 w-48" />
                {Array.from({ length: 5 }, (_, index) => (
                  <Skeleton key={index} className="h-4 w-full max-w-2xl" />
                ))}
              </section>
            </div>

            <aside className="hidden space-y-4 lg:block">
              <Skeleton className="h-6 w-48" />
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <Skeleton className="size-20 shrink-0 rounded-sm" />
                  <div className="w-full space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </aside>
          </div>
        </div>

        <section className="mx-auto mt-6 max-w-7xl space-y-4 px-4 lg:hidden">
          <div className="border-t border-border/60" />
          <Skeleton className="h-6 w-48" />
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="size-14 shrink-0 rounded-sm" />
              <div className="w-full space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </section>
      </div>
    </LoadingStatus>
  );
}

export function AppPageSkeleton() {
  return (
    <LoadingStatus label="Loading page">
      <div aria-hidden="true" className="mx-auto w-full max-w-7xl px-4 py-8">
        <Skeleton className="mb-8 h-10 w-56 max-w-full" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => (
            <MixCardPlaceholder key={index} />
          ))}
        </div>
      </div>
    </LoadingStatus>
  );
}
