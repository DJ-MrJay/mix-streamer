import MixRouteLoader from "@/components/navigation/mix-route-loader";
import { cn } from "@/lib/utils";

type CenteredRouteLoaderProps = {
  variant?: "overlay" | "page";
  className?: string;
};

export default function CenteredRouteLoader({
  variant = "page",
  className,
}: CenteredRouteLoaderProps) {
  return (
    <div
      aria-live="polite"
      role="status"
      className={cn(
        "flex items-center justify-center bg-background/70 backdrop-blur-md",
        variant === "overlay"
          ? "pointer-events-none fixed inset-0 z-50"
          : "min-h-[calc(100dvh-68px)] sm:min-h-[calc(100dvh-80px)]",
        className,
      )}
    >
      <MixRouteLoader className="scale-110" />
    </div>
  );
}
