import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  getDisplayTrackInfo,
  getMixHref,
  getMixMediaType,
  type MixRecord,
} from "@mix/core";

import { fontFamily } from "@/fonts";
import { colors, spacing } from "@/theme";

import { MixCover } from "./mix-cover";

export function MixRow({ mix }: { mix: MixRecord }) {
  const router = useRouter();
  const trackInfo = getDisplayTrackInfo(mix);
  const href = getMixHref(mix);
  const mediaLabel = getMixMediaType(mix) === "video" ? "Video" : "Audio";

  return (
    <Pressable
      accessibilityLabel={`${trackInfo.title}${trackInfo.artist ? ` by ${trackInfo.artist}` : ""}`}
      accessibilityRole="button"
      disabled={!href}
      onPress={() => {
        if (href) {
          router.push(href);
        }
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <MixCover mix={mix} width={56} height={56} />
      <View style={styles.textGroup}>
        <Text numberOfLines={1} style={styles.title}>
          {trackInfo.title}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {[trackInfo.artist, mediaLabel].filter(Boolean).join(" • ")}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  textGroup: {
    flex: 1,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 15,
  },
  meta: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    marginTop: 2,
  },
  chevron: {
    color: colors.mutedForeground,
    fontSize: 24,
  },
});
