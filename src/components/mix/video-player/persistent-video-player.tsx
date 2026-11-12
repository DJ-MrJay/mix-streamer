"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  AUDIO_PLAYBACK_STARTED_EVENT,
  VIDEO_PIP_BEFORE_NAVIGATION_EVENT,
  VIDEO_PIP_REQUEST_FAILED_EVENT,
  VIDEO_PIP_STATE_CHANGED_EVENT,
  VIDEO_PLAYBACK_STARTED_EVENT,
  type VideoPictureInPictureChangedDetail,
  type VideoPlaybackStartedDetail,
} from "@/lib/playback-coordination";

import { VideoPlayer as CustomVideoPlayer } from "./VideoPlayer";
import { exitPiP, isPiPSupported, isVideoInPiP } from "./pip";

import type { VideoPlayerProps } from "./types";

type PersistentVideo = Pick<
  VideoPlayerProps,
  | "poster"
  | "title"
  | "autoPlay"
  | "onEnded"
  | "resumeTime"
  | "onResumeTimeChange"
  | "onClearResumeTime"
> & {
  mixId: string;
};

type PersistentVideoContextValue = {
  registerVideo: (video: PersistentVideo) => void;
  setAnchor: (anchor: HTMLDivElement | null) => void;
};

const PersistentVideoContext =
  createContext<PersistentVideoContextValue | null>(null);

const isVideoDetailPath = (pathname: string) =>
  /^\/videomix\/[^/]+\/?$/.test(pathname);

function PersistentVideoSurface({
  video,
  anchor,
  pathname,
}: {
  video: PersistentVideo | null;
  anchor: HTMLDivElement | null;
  pathname: string;
}) {
  const surfaceRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;

    const updatePosition = () => {
      if (anchor?.isConnected && isVideoDetailPath(pathname)) {
        const bounds = anchor.getBoundingClientRect();
        Object.assign(surface.style, {
          left: `${bounds.left}px`,
          top: `${bounds.top}px`,
          width: `${bounds.width}px`,
          height: `${bounds.height}px`,
          opacity: "1",
          pointerEvents: "auto",
        });
        return;
      }

      Object.assign(surface.style, {
        left: "0",
        top: "-10000px",
        width: "320px",
        height: "180px",
        opacity: "0.01",
        pointerEvents: "none",
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    const observer = new ResizeObserver(updatePosition);
    if (anchor) observer.observe(anchor);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      observer.disconnect();
    };
  }, [anchor, pathname, video]);

  if (!video) return null;

  return (
    <div
      ref={surfaceRef}
      className="fixed z-20"
      style={{ position: "fixed", visibility: "visible" }}
    >
      <CustomVideoPlayer
        key={video.mixId}
        src={`/api/stream/${video.mixId}`}
        mediaId={video.mixId}
        poster={video.poster}
        title={video.title}
        autoPlay={video.autoPlay}
        onEnded={video.onEnded}
        resumeTime={video.resumeTime}
        onResumeTimeChange={video.onResumeTimeChange}
        onClearResumeTime={video.onClearResumeTime}
        isSurfaceVisible={
          Boolean(anchor?.isConnected) && isVideoDetailPath(pathname)
        }
        className="h-full w-full rounded-none md:rounded-lg"
      />
    </div>
  );
}

export function PersistentVideoPlayerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [video, setVideo] = useState<PersistentVideo | null>(null);
  const [anchor, setAnchorState] = useState<HTMLDivElement | null>(null);
  const pipSourceIdRef = useRef<string | null>(null);
  const pipReturnHrefRef = useRef<string | null>(null);
  const pendingReturnHrefRef = useRef<string | null>(null);
  const closePictureInPicture = useCallback(() => {
    const pipVideo =
      (document.pictureInPictureElement as HTMLVideoElement | null) ??
      Array.from(document.querySelectorAll("video")).find(isVideoInPiP) ??
      null;
    if (!pipVideo) return;

    pipVideo.pause();
    void exitPiP(pipVideo).catch((error: unknown) => {
      console.error("Unable to close picture-in-picture:", error);
    });
  }, []);
  const registerVideo = useCallback((nextVideo: PersistentVideo) => {
    setVideo(nextVideo);
  }, []);
  const setAnchor = useCallback((nextAnchor: HTMLDivElement | null) => {
    setAnchorState(nextAnchor);
  }, []);

  useEffect(() => {
    const handlePictureInPictureState = (event: Event) => {
      const { sourceId, isPiP } = (
        event as CustomEvent<VideoPictureInPictureChangedDetail>
      ).detail;

      if (isPiP) {
        pipSourceIdRef.current = sourceId;
        pipReturnHrefRef.current =
          pendingReturnHrefRef.current ?? pipReturnHrefRef.current;
        pendingReturnHrefRef.current = null;
        return;
      }

      if (pipSourceIdRef.current !== sourceId) return;
      pipSourceIdRef.current = null;

      const returnHref = pipReturnHrefRef.current;
      pipReturnHrefRef.current = null;

      if (!returnHref) {
        // PiP was entered manually and the user has left the detail page.
        // Do not keep an invisible player running off-screen.
        if (!isVideoDetailPath(window.location.pathname)) {
          const element = document.querySelector("video");
          element?.pause();
          setVideo(null);
        }
        return;
      }

      const returnUrl = new URL(returnHref, window.location.href);
      if (
        returnUrl.origin === window.location.origin &&
        (returnUrl.pathname !== window.location.pathname ||
          returnUrl.search !== window.location.search)
      ) {
        router.replace(
          `${returnUrl.pathname}${returnUrl.search}${returnUrl.hash}`,
          { scroll: false },
        );
      }
    };

    const handleAudioPlayback = () => {
      pipReturnHrefRef.current = null;
      pendingReturnHrefRef.current = null;
      closePictureInPicture();
    };

    const handleVideoPlayback = (event: Event) => {
      const { sourceId } = (event as CustomEvent<VideoPlaybackStartedDetail>)
        .detail;
      if (pipSourceIdRef.current && pipSourceIdRef.current !== sourceId) {
        pipReturnHrefRef.current = null;
        pendingReturnHrefRef.current = null;
        closePictureInPicture();
      }
    };

    window.addEventListener(
      VIDEO_PIP_STATE_CHANGED_EVENT,
      handlePictureInPictureState,
    );
    const handlePictureInPictureRequestFailed = () => {
      pendingReturnHrefRef.current = null;
    };
    window.addEventListener(AUDIO_PLAYBACK_STARTED_EVENT, handleAudioPlayback);
    window.addEventListener(VIDEO_PLAYBACK_STARTED_EVENT, handleVideoPlayback);
    window.addEventListener(
      VIDEO_PIP_REQUEST_FAILED_EVENT,
      handlePictureInPictureRequestFailed,
    );
    return () => {
      window.removeEventListener(
        VIDEO_PIP_STATE_CHANGED_EVENT,
        handlePictureInPictureState,
      );
      window.removeEventListener(
        VIDEO_PIP_REQUEST_FAILED_EVENT,
        handlePictureInPictureRequestFailed,
      );
      window.removeEventListener(
        AUDIO_PLAYBACK_STARTED_EVENT,
        handleAudioPlayback,
      );
      window.removeEventListener(
        VIDEO_PLAYBACK_STARTED_EVENT,
        handleVideoPlayback,
      );
    };
  }, [closePictureInPicture, router]);

  useEffect(() => {
    const handleNavigationClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !isVideoDetailPath(pathname)
      ) {
        return;
      }

      if (!(event.target instanceof Element)) return;

      const anchorElement = event.target.closest("a[href]");
      const navigationElement = event.target.closest(
        "[data-navigation-href], button[aria-label='Back']",
      );
      if (!anchorElement && !navigationElement) return;

      if (
        anchorElement instanceof HTMLAnchorElement &&
        anchorElement.target &&
        anchorElement.target !== "_self"
      ) {
        return;
      }

      const href =
        anchorElement?.getAttribute("href") ??
        navigationElement?.getAttribute("data-navigation-href");

      if (href) {
        const destination = new URL(href, window.location.href);
        if (
          isVideoDetailPath(destination.pathname) &&
          destination.pathname !== window.location.pathname
        ) {
          pipReturnHrefRef.current = null;
          pendingReturnHrefRef.current = null;
          return;
        }
        if (
          destination.origin !== window.location.origin ||
          (destination.pathname === window.location.pathname &&
            destination.search === window.location.search)
        ) {
          return;
        }
      }

      const currentVideo = document.querySelector("video");
      if (
        currentVideo &&
        isPiPSupported(currentVideo) &&
        !currentVideo.paused &&
        !currentVideo.ended &&
        !pipSourceIdRef.current
      ) {
        pendingReturnHrefRef.current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      }
      window.dispatchEvent(new Event(VIDEO_PIP_BEFORE_NAVIGATION_EVENT));
    };

    document.addEventListener("click", handleNavigationClick, true);
    return () =>
      document.removeEventListener("click", handleNavigationClick, true);
  }, [pathname]);

  useEffect(() => {
    if (isVideoDetailPath(pathname)) return;
    if (pipSourceIdRef.current) return;

    const stopPlayback = () => {
      const element = document.querySelector("video");
      element?.pause();
      setVideo(null);
    };

    if (!pendingReturnHrefRef.current) {
      stopPlayback();
      return;
    }

    // A PiP request was started before this navigation; give the browser a
    // moment to enter PiP before deciding the video should stop.
    const timer = window.setTimeout(() => {
      if (pipSourceIdRef.current) return;
      pendingReturnHrefRef.current = null;
      stopPlayback();
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <PersistentVideoContext.Provider value={{ registerVideo, setAnchor }}>
      {children}
      <PersistentVideoSurface
        video={video}
        anchor={anchor}
        pathname={pathname}
      />
    </PersistentVideoContext.Provider>
  );
}

export function usePersistentVideoPlayer() {
  const context = useContext(PersistentVideoContext);
  if (!context) {
    throw new Error(
      "usePersistentVideoPlayer must be used within PersistentVideoPlayerProvider",
    );
  }
  return context;
}
