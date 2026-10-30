"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const HOMEPAGE_SCROLL_THRESHOLD = 100;
const HOMEPAGE_TOP_REVEAL_DELAY = 10_000;

type HomepageScrollContextValue = {
  isHomepageScrolled: boolean;
  shouldSlideIn: boolean;
  shouldRevealAtTop: boolean;
};

const HomepageScrollContext = createContext<HomepageScrollContextValue | null>(
  null,
);

export function useHomepageScroll() {
  const context = useContext(HomepageScrollContext);

  if (!context) {
    throw new Error(
      "useHomepageScroll must be used within HomepageScrollProvider",
    );
  }

  return context;
}

export default function HomepageScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHomepage = pathname === "/";
  const [isHomepageScrolled, setIsHomepageScrolled] = useState(false);
  const [shouldSlideIn, setShouldSlideIn] = useState(true);
  const [shouldRevealAtTop, setShouldRevealAtTop] = useState(false);
  const homepageScrolledRef = useRef(false);
  const slideFrameRef = useRef<number | null>(null);
  const topRevealTimerRef = useRef<number | null>(null);
  const topRevealActiveRef = useRef(false);

  useEffect(() => {
    homepageScrolledRef.current = false;
    topRevealActiveRef.current = false;

    if (topRevealTimerRef.current !== null) {
      window.clearTimeout(topRevealTimerRef.current);
      topRevealTimerRef.current = null;
    }

    if (!isHomepage) {
      const resetFrame = window.requestAnimationFrame(() => {
        setIsHomepageScrolled(false);
        setShouldSlideIn(true);
        setShouldRevealAtTop(false);
      });

      return () => window.cancelAnimationFrame(resetFrame);
    }

    const clearTopRevealTimer = () => {
      if (topRevealTimerRef.current === null) {
        return;
      }

      window.clearTimeout(topRevealTimerRef.current);
      topRevealTimerRef.current = null;
    };

    const startTopRevealTimer = () => {
      if (
        topRevealTimerRef.current !== null ||
        topRevealActiveRef.current
      ) {
        return;
      }

      topRevealTimerRef.current = window.setTimeout(() => {
        topRevealTimerRef.current = null;

        if (window.scrollY > 0 || homepageScrolledRef.current) {
          return;
        }

        topRevealActiveRef.current = true;
        setShouldRevealAtTop(true);
      }, HOMEPAGE_TOP_REVEAL_DELAY);
    };

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const nextIsScrolled = currentScrollY > HOMEPAGE_SCROLL_THRESHOLD;
      const isAtHeroTop = currentScrollY <= 0;

      if (isAtHeroTop) {
        startTopRevealTimer();
      } else {
        clearTopRevealTimer();

        if (topRevealActiveRef.current) {
          topRevealActiveRef.current = false;
          setShouldRevealAtTop(false);
        }
      }

      if (nextIsScrolled === homepageScrolledRef.current) {
        return;
      }

      homepageScrolledRef.current = nextIsScrolled;
      setIsHomepageScrolled(nextIsScrolled);

      if (slideFrameRef.current !== null) {
        window.cancelAnimationFrame(slideFrameRef.current);
      }

      if (nextIsScrolled) {
        setShouldSlideIn(false);
        slideFrameRef.current = window.requestAnimationFrame(() => {
          slideFrameRef.current = null;
          setShouldSlideIn(true);
        });
      } else {
        setShouldSlideIn(true);
        slideFrameRef.current = null;
      }
    };

    const initialFrame = window.requestAnimationFrame(() => {
      if (
        !homepageScrolledRef.current &&
        !topRevealActiveRef.current
      ) {
        setIsHomepageScrolled(false);
        setShouldSlideIn(true);
        setShouldRevealAtTop(false);
      }
      handleScroll();
    });
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(initialFrame);
      if (slideFrameRef.current !== null) {
        window.cancelAnimationFrame(slideFrameRef.current);
        slideFrameRef.current = null;
      }
      if (topRevealTimerRef.current !== null) {
        window.clearTimeout(topRevealTimerRef.current);
        topRevealTimerRef.current = null;
      }
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isHomepage]);

  return (
    <HomepageScrollContext.Provider
      value={{ isHomepageScrolled, shouldSlideIn, shouldRevealAtTop }}
    >
      {children}
    </HomepageScrollContext.Provider>
  );
}
