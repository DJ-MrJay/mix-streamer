"use client";

import Link from "next/link";
import { HeadphonesIcon, VideoCameraIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { MixMediaType } from "@/types/mix";

const versionOptions = [
  {
    mediaType: "audio",
    label: "Audio",
    icon: HeadphonesIcon,
  },
  {
    mediaType: "video",
    label: "Video",
    icon: VideoCameraIcon,
  },
] as const satisfies Array<{
  mediaType: MixMediaType;
  label: string;
  icon: typeof HeadphonesIcon;
}>;

export default function MixVersionToggle({
  activeMediaType,
  audioHref,
  videoHref,
}: {
  activeMediaType: MixMediaType;
  audioHref: string | null;
  videoHref: string | null;
}) {
  if (!audioHref || !videoHref) {
    return null;
  }

  const hrefByMediaType: Record<MixMediaType, string> = {
    audio: audioHref,
    video: videoHref,
  };

  return (
    <div
      aria-label="Available mix versions"
      className="inline-flex items-center gap-0.5 rounded-full bg-card/85 p-0.5"
    >
      {versionOptions.map(
        ({ mediaType, label, icon: Icon }) => {
          const isActive = activeMediaType === mediaType;
          const sharedClassName =
            "inline-flex size-8 items-center justify-center rounded-full transition-colors";

          if (isActive) {
            return (
              <span
                key={mediaType}
                aria-current="page"
                aria-label={label}
                className={cn(
                  sharedClassName,
                  "pointer-events-none bg-background text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
                )}
              >
                <Icon className="size-[18px]" />
              </span>
            );
          }

          return (
            <Link
              key={mediaType}
              href={hrefByMediaType[mediaType]}
              aria-label={label}
              className={cn(
                sharedClassName,
                "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <Icon className="size-[18px]" />
            </Link>
          );
        },
      )}
    </div>
  );
}
