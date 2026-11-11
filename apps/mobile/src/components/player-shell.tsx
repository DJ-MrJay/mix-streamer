import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PlayerBar } from "@/components/player-bar";
import { usePlayer } from "@/lib/player";
import { colors, layout } from "@/theme";

export function PlayerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlayerBarVisible = usePlayer((state) => state.isPlayerBarVisible);
  const isVideoRoute = pathname.startsWith("/videomix");
  const showPlayerBar =
    Boolean(currentTrack) && isPlayerBarVisible && !isVideoRoute;

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.content,
          showPlayerBar
            ? { paddingBottom: layout.playerBarHeight + insets.bottom }
            : null,
        ]}
      >
        {children}
      </View>
      {showPlayerBar ? <PlayerBar bottomInset={insets.bottom} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
});
