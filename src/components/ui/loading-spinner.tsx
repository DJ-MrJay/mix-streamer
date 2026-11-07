"use client";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

type LoadingSpinnerProps = {
  label: string;
  className?: string;
};

export default function LoadingSpinner({
  label,
  className,
}: LoadingSpinnerProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <span role="status" className="inline-flex items-center">
      <motion.span
        aria-hidden="true"
        className={cn(
          "block shrink-0 rounded-full border-[3px] border-my-light-blue/25 border-t-my-light-blue",
          className,
        )}
        animate={
          shouldReduceMotion ? undefined : { transform: "rotate(360deg)" }
        }
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
