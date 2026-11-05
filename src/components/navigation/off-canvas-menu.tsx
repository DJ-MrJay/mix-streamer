"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ListPlusIcon,
  MoonStarsIcon,
  MusicNotesSimpleIcon,
  SunIcon,
  UserCheckIcon,
  VideoCameraIcon,
  ChatCircleDotsIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import AppImage from "@/components/ui/app-image";
import type { AppTheme } from "@/lib/theme";

const navigationLinks = [
  { href: "/about/", label: "About", icon: UserCheckIcon },
  { href: "/audiomixes/", label: "Audio Mixes", icon: MusicNotesSimpleIcon },
  { href: "/videomixes/", label: "Video Mixes", icon: VideoCameraIcon },
];

export default function OffCanvasMenu({
  theme,
  onThemeChange,
  controlClassName,
  topBarIsSpacious,
}: {
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  controlClassName: string;
  topBarIsSpacious: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const panelId = useId();
  const shouldReduceMotion = useReducedMotion();
  const animationDuration = shouldReduceMotion ? 0 : 0.22;

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const topBar = trigger?.closest("header");
    if (!trigger || !topBar) {
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const topBarRect = topBar.getBoundingClientRect();

    setPanelPosition({
      // 5px gap between the top of the panel and the bottom of the top bar.
      top: topBarRect.bottom + 5,
      // Align the panel's right edge with the outer right edge of the
      // trigger container (the rounded-full p-2 button). Use clientWidth
      // so a visible vertical scrollbar doesn't offset the calculation.
      right: Math.max(
        0,
        document.documentElement.clientWidth - triggerRect.right,
      ),
    });
  }, []);

  // Track size changes of the header/trigger while open.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updatePanelPosition();

    // Re-measure after paint so the panel mounts already aligned.
    const raf = requestAnimationFrame(updatePanelPosition);

    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition);
    };
  }, [isOpen, updatePanelPosition]);

  // Dismissal + escape handling. Page scrolling is intentionally NOT locked:
  // the panel scrolls independently, so the page behind it remains usable.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) {
        return;
      }

      if (
        triggerRef.current?.contains(event.target) ||
        panelRef.current?.contains(event.target)
      ) {
        return;
      }

      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) {
            // Capture alignment immediately so the panel mounts in place.
            updatePanelPosition();
          }
          setIsOpen((open) => !open);
        }}
        className={`rounded-full p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${controlClassName}`}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isOpen ? "close" : "open"}
            className="flex size-6 items-center justify-center"
            initial={{ opacity: 0, rotate: -90, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 90, scale: 0.8 }}
            transition={{ duration: animationDuration }}
          >
            {isOpen ? (
              <XIcon className="size-6 text-foreground" />
            ) : (
              <ListPlusIcon className="size-6 text-foreground" />
            )}
          </motion.span>
        </AnimatePresence>
      </button>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {isOpen && panelPosition !== null ? (
                <motion.nav
                  ref={panelRef}
                  id={panelId}
                  aria-label="Site menu"
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{
                    duration: animationDuration,
                    ease: "easeOut",
                  }}
                  style={{
                    top: panelPosition.top,
                    // Stretch to the viewport bottom, leaving a 5px breather.
                    bottom: 5,
                    right: panelPosition.right,
                  }}
                  className="fixed z-50 flex w-[80vw] flex-col overflow-y-auto overscroll-contain rounded-md bg-card/95 p-6 text-card-foreground shadow-2xl sm:w-[360px] sm:p-8"
                >
                  <div className="flex flex-col gap-1">
                    {navigationLinks.map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setIsOpen(false)}
                        className="flex min-h-11 items-center gap-4 text-lg font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Icon
                          weight="bold"
                          className="size-6 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </Link>
                    ))}
                    <a
                      href="https://wa.me/djmrjay"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsOpen(false)}
                      className="flex min-h-11 items-center gap-4 text-lg font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <ChatCircleDotsIcon
                        weight="bold"
                        className="size-6 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Chat</span>
                    </a>
                  </div>

                  <section
                    aria-labelledby={`${panelId}-appearance`}
                    className="mt-6"
                  >
                    <h2
                      id={`${panelId}-appearance`}
                      className="mb-3 text-base font-semibold"
                    >
                      Appearance
                    </h2>
                    <div
                      role="group"
                      aria-label="Color theme"
                      className="grid grid-cols-2 rounded-full bg-muted p-1"
                    >
                      <button
                        type="button"
                        aria-pressed={theme === "light"}
                        onClick={() => onThemeChange("light")}
                        className={`flex py-2 items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                          theme === "light"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <SunIcon className="size-5" aria-hidden="true" />
                        <span>Light</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={theme === "dark"}
                        onClick={() => onThemeChange("dark")}
                        className={`flex py-2 items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                          theme === "dark"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <MoonStarsIcon className="size-5" aria-hidden="true" />
                        <span>Dark</span>
                      </button>
                    </div>
                  </section>

                  <div className="mt-auto grid grid-cols-2 gap-3 border-t border-border pt-4">
                    <div className="flex flex-col items-start">
                      <Link
                        href="/terms/"
                        onClick={() => setIsOpen(false)}
                        className="rounded-md py-2 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        Terms of Use
                      </Link>
                      <Link
                        href="/dmca/"
                        onClick={() => setIsOpen(false)}
                        className="rounded-md py-2 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        DMCA Policy
                      </Link>
                    </div>
                    <Link
                      href="/privacy/"
                      onClick={() => setIsOpen(false)}
                      className="h-fit rounded-md py-2 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Privacy Policy
                    </Link>
                  </div>
                </motion.nav>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
