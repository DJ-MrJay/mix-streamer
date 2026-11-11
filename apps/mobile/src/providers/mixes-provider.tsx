import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getTracklistsFromEntries,
  type MixRecord,
  type TracklistEntry,
  type TracklistsBySlug,
} from "@mix/core";

import { getMixRepository } from "@/lib/mix-repository";

type MixesContextValue = {
  mixes: MixRecord[];
  tracklistEntriesBySlug: Record<string, TracklistEntry[]>;
  tracklistsBySlug: TracklistsBySlug;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
};

const MixesContext = createContext<MixesContextValue | null>(null);

export function useMixes() {
  const context = useContext(MixesContext);

  if (!context) {
    throw new Error("useMixes must be used within MixesProvider");
  }

  return context;
}

export function MixesProvider({ children }: { children: ReactNode }) {
  const [mixes, setMixes] = useState<MixRecord[]>([]);
  const [tracklistEntriesBySlug, setTracklistEntriesBySlug] = useState<
    Record<string, TracklistEntry[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    setIsLoading(true);
    setError(null);

    const load = async () => {
      try {
        const repository = getMixRepository();
        const loadedMixes = await repository.getMixes();
        const loadedTracklists = loadedMixes.length
          ? await repository.getTracklistEntriesForMixes(loadedMixes)
          : {};

        if (!isActive) {
          return;
        }

        setMixes(loadedMixes);
        setTracklistEntriesBySlug(loadedTracklists);
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load mixes.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      isActive = false;
    };
  }, [reloadCount]);

  const refresh = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  const tracklistsBySlug = useMemo(
    () => getTracklistsFromEntries(tracklistEntriesBySlug),
    [tracklistEntriesBySlug],
  );

  const value = useMemo<MixesContextValue>(
    () => ({
      mixes,
      tracklistEntriesBySlug,
      tracklistsBySlug,
      isLoading,
      error,
      refresh,
    }),
    [
      mixes,
      tracklistEntriesBySlug,
      tracklistsBySlug,
      isLoading,
      error,
      refresh,
    ],
  );

  return (
    <MixesContext.Provider value={value}>{children}</MixesContext.Provider>
  );
}
