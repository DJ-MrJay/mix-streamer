import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PlayerShell } from "@/components/player-shell";
import { useAppFonts } from "@/fonts";
import { initializePlayer } from "@/lib/player";
import { MixesProvider } from "@/providers/mixes-provider";
import { brand, colors } from "@/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const [isPlayerReady, setIsPlayerReady] = useState(false);

  useEffect(() => {
    void initializePlayer().then(() => setIsPlayerReady(true));
  }, []);

  if ((!fontsLoaded && !fontError) || !isPlayerReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={brand.lightBlue} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <MixesProvider>
        <PlayerShell>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          />
        </PlayerShell>
      </MixesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: "center",
  },
});
