import AppImage from "@/components/ui/app-image";
import { cn } from "@/lib/utils";

export const DEFAULT_ROUTE_LOADER_TITLE = "Loading";
export const DEFAULT_ROUTE_LOADER_DESCRIPTION = "Loading...";

type MixRouteLoaderProps = {
  className?: string;
};

export default function MixRouteLoader({ className }: MixRouteLoaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center",
        className,
      )}
    >
      <div className="relative flex size-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
        <div className="relative flex size-16 items-center justify-center rounded-full bg-background/65 shadow-[0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-sm">
          <AppImage
            src="/djmrjay-logo-light.svg"
            alt=""
            width={44}
            height={44}
            unoptimized
            className="hidden h-10 w-10 dark:block"
          />
          <AppImage
            src="/djmrjay-logo-dark.svg"
            alt=""
            width={44}
            height={44}
            unoptimized
            className="block h-10 w-10 dark:hidden"
          />
        </div>
      </div>
    </div>
  );
}
