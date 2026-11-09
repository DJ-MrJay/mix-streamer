"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

const BAR_COUNT = 4;
const IDLE_SCALE = 0.2;
const MIN_SCALE = 0.25;
const MAX_SCALE = 1;
const MIN_TICK_MS = 45;
const MAX_TICK_MS = 110;

export default function SoundBars({
  isPlaying,
  className,
}: {
  isPlaying: boolean;
  className?: string;
}) {
  const barsRef = useRef<HTMLSpanElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = isPlaying && !shouldReduceMotion;

  useEffect(() => {
    const bars = Array.from(barsRef.current?.children ?? []).filter(
      (bar): bar is HTMLElement => bar instanceof HTMLElement,
    );

    if (!shouldAnimate) {
      bars.forEach((bar) => {
        bar.style.transform = `scaleY(${IDLE_SCALE})`;
      });
      return;
    }

    const timers: number[] = [];
    const tick = (bar: HTMLElement) => {
      const scale = MIN_SCALE + Math.random() * (MAX_SCALE - MIN_SCALE);
      bar.style.transform = `scaleY(${scale.toFixed(3)})`;
      timers.push(
        window.setTimeout(
          () => tick(bar),
          MIN_TICK_MS + Math.random() * (MAX_TICK_MS - MIN_TICK_MS),
        ),
      );
    };

    bars.forEach((bar) => {
      timers.push(
        window.setTimeout(() => tick(bar), Math.random() * MAX_TICK_MS),
      );
    });

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [shouldAnimate]);

  return (
    <span
      ref={barsRef}
      aria-hidden="true"
      data-playing={shouldAnimate}
      className={cn("flex h-4 w-7 items-end gap-[2px]", className)}
    >
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          className="h-full w-[2px] origin-bottom rounded-sm bg-current transition-transform duration-75 ease-out"
          style={{ transform: `scaleY(${IDLE_SCALE})` }}
        />
      ))}
    </span>
  );
}
