import PlayerLayoutShell from "@/components/layout/player-layout-shell";
import { getMixes } from "@/lib/mixes";
import {
  getTracklistEntriesForMixes,
  getTracklistsForMixes,
} from "@/lib/tracklists";

export default async function PlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const mixes = await getMixes();
  const tracklistsBySlug = await getTracklistsForMixes(mixes);
  const tracklistEntriesBySlug = await getTracklistEntriesForMixes(mixes);

  return (
    <PlayerLayoutShell
      searchMixes={mixes}
      tracklistsBySlug={tracklistsBySlug}
      tracklistEntriesBySlug={tracklistEntriesBySlug}
    >
      {children}
    </PlayerLayoutShell>
  );
}
