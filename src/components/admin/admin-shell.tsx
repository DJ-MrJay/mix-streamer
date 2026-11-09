import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowsClockwiseIcon,
  ClockCountdownIcon,
} from "@phosphor-icons/react/ssr";

export type AdminTask = "timings" | "metadata";

const TASKS = [
  {
    id: "timings",
    label: "Track timings",
    description: "Set start times for each track.",
    Icon: ClockCountdownIcon,
  },
  {
    id: "metadata",
    label: "Metadata sync",
    description: "Import mixes and refresh metadata.",
    Icon: ArrowsClockwiseIcon,
  },
] as const satisfies ReadonlyArray<{
  id: AdminTask;
  label: string;
  description: string;
  Icon: Icon;
}>;

export default function AdminShell({
  activeTask,
  children,
}: {
  activeTask: AdminTask;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <p className="text-xs font-medium tracking-[0.24em] text-muted-foreground uppercase">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
          Dashboard
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Admin tasks"
          className="lg:sticky lg:top-24 lg:self-start"
        >
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {TASKS.map(({ id, label, description, Icon }) => {
              const isActive = id === activeTask;

              return (
                <li key={id} className="shrink-0">
                  <Link
                    href={`/admin?task=${id}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-sm border px-3 py-2 transition lg:flex-col lg:items-start lg:gap-1 ${
                      isActive
                        ? "border-border bg-card text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      {label}
                    </span>
                    <span className="hidden text-xs text-muted-foreground lg:inline">
                      {description}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
