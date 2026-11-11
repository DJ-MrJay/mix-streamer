import { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import {
  filterMixesByMediaType,
  type MixMediaType,
} from "@mix/core";

import { MixCard } from "@/components/mix-card";
import { ScreenHeader } from "@/components/screen-header";
import { ScreenShell } from "@/components/screen-shell";
import { StateMessage } from "@/components/state-message";
import { useMixes } from "@/providers/mixes-provider";
import { spacing } from "@/theme";

const MAX_CONTENT_WIDTH = 720;

export function MixArchiveScreen({ mediaType }: { mediaType: MixMediaType }) {
  const router = useRouter();
  const { mixes, isLoading, error, refresh } = useMixes();
  const { width } = useWindowDimensions();

  const archiveMixes = useMemo(
    () => filterMixesByMediaType(mixes, mediaType),
    [mixes, mediaType],
  );

  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const cardWidth = Math.floor(
    (contentWidth - spacing.lg * 2 - spacing.md) / 2,
  );
  const title = mediaType === "video" ? "Video mixes" : "Audio mixes";

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <ScreenShell>
      <ScreenHeader
        onBack={goBack}
        subtitle={`${archiveMixes.length} mix${archiveMixes.length === 1 ? "" : "es"}`}
        title={title}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {error && !mixes.length ? (
          <StateMessage
            actionLabel="Try again"
            description={error}
            onAction={refresh}
            title="Mixes could not be loaded"
          />
        ) : isLoading && !mixes.length ? (
          <StateMessage isLoading title="Loading mixes…" />
        ) : archiveMixes.length ? (
          <View style={[styles.grid, { width: contentWidth }]}>
            {archiveMixes.map((mix) => (
              <MixCard key={mix.id} mix={mix} width={cardWidth} />
            ))}
          </View>
        ) : (
          <StateMessage
            description="New mixes will appear here as they are published."
            title={`No ${mediaType} mixes yet`}
          />
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    alignItems: "center",
    paddingBottom: spacing.xxl,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
});
