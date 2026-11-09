"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import SiteFooter from "@/components/layout/site-footer";
import HomepageScrollProvider from "@/components/navigation/homepage-scroll-provider";
import TopBarProvider from "@/components/navigation/top-bar-provider";
import PlayerBar from "@/components/player/player-bar";
import { PersistentVideoPlayerProvider } from "@/components/mix/video-player/persistent-video-player";
import type { MixRecord, TracklistsBySlug } from "@/types/mix";

const shouldHidePlayerBar = (pathname: string) =>
  pathname.startsWith("/videomix") ||
  (pathname.startsWith("/admin") && !pathname.startsWith("/admin/timings"));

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
  const isAboutPage = pathname === "/about" || pathname === "/about/";
  const footerRef = useRef<HTMLElement>(null);
  const [isAboutFooterVisible, setIsAboutFooterVisible] = useState(false);
  const mainPaddingClass = pathname === "/" || isAboutPage ? "" : "pb-12";

  useEffect(() => {
    if (!isAboutPage) {
      return;
    }

    const footer = footerRef.current;
    if (!footer) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) {
        return;
      }

      setIsAboutFooterVisible(entry.isIntersecting);
    });

    observer.observe(footer);
    return () => observer.disconnect();
  }, [isAboutPage]);

  return (
    <PersistentVideoPlayerProvider>
      <div
        className={`flex min-h-dvh flex-col bg-background text-foreground ${
          hidePlayerBar || isAboutPage
            ? ""
            : "pb-[calc(var(--player-bar-height)+env(safe-area-inset-bottom))]"
        }`}
      >
        <HomepageScrollProvider>
          <TopBarProvider
            searchMixes={searchMixes}
            tracklistsBySlug={tracklistsBySlug}
          >
            <main
              className={`flex-1 ${mainPaddingClass} ${
                isAboutPage ? "bg-background" : ""
              }`}
            >
              {children}
            </main>
          </TopBarProvider>
          <SiteFooter
            footerRef={footerRef}
            className={
              isAboutPage
                ? "pb-[calc(1.5rem+var(--player-bar-height)+env(safe-area-inset-bottom))]"
                : ""
            }
          />
          {hidePlayerBar ? null : (
            <PlayerBar
              availableMixes={searchMixes}
              isPageVisible={!isAboutPage || isAboutFooterVisible}
            />
          )}
        </HomepageScrollProvider>
      </div>
    </PersistentVideoPlayerProvider>
  );
}
