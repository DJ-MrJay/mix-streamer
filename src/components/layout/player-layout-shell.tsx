"use client";

import { usePathname } from "next/navigation";

import SiteFooter from "@/components/layout/site-footer";
import HomepageScrollProvider from "@/components/navigation/homepage-scroll-provider";
import RouteLoadingProvider from "@/components/navigation/route-loading-provider";
import TopBarProvider from "@/components/navigation/top-bar-provider";
import PlayerBar from "@/components/player/player-bar";
import type { MixRecord, TracklistsBySlug } from "@/types/mix";

const shouldHidePlayerBar = (pathname: string) => pathname.startsWith("/admin");

export default function PlayerLayoutShell({
  children,
  searchMixes,
  tracklistsBySlug,
}: {
  children: React.ReactNode;
  searchMixes: MixRecord[];
  tracklistsBySlug: TracklistsBySlug;
}) {
  const pathname = usePathname();
  const hidePlayerBar = shouldHidePlayerBar(pathname);
  const mainPaddingClass = pathname === "/" ? "" : "pb-12";

  return (
    <RouteLoadingProvider>
      <div
        className={`flex min-h-dvh flex-col bg-background text-foreground ${
          hidePlayerBar
            ? ""
            : "pb-[calc(var(--player-bar-height)+env(safe-area-inset-bottom))]"
        }`}
      >
        <HomepageScrollProvider>
          <TopBarProvider
            searchMixes={searchMixes}
            tracklistsBySlug={tracklistsBySlug}
          >
            <main className={`flex-1 ${mainPaddingClass}`}>{children}</main>
          </TopBarProvider>
          <SiteFooter />
          {hidePlayerBar ? null : <PlayerBar availableMixes={searchMixes} />}
        </HomepageScrollProvider>
      </div>
    </RouteLoadingProvider>
  );
}
