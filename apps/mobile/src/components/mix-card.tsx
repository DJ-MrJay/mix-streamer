import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { getDisplayTrackInfo, getMixHref, getMixMediaType, type MixRecord } from "@mix/core";

import { fontFamily } from "@/fonts";
import { colors, brand, radius, spacing } from "@/theme";

import { MixCover } from "./mix-cover";

export function MixCard({
  mix,
  width = 156,
}: {
  mix: MixRecord;
  width?: number;
}) {
  const router = useRouter();
  const trackInfo = getDisplayTrackInfo(mix);
  const href = getMixHref(mix);
  const mediaType = getMixMediaType(mix);
  const mediaLabel = mediaType === "video" ? "Video" : "Audio";
  const coverHeight = mediaType === "video" ? Math.round(width * (9 / 16)) : width;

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
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}
    >
      <View style={styles.coverWrapper}>
        <MixCover mix={mix} width={width} height={coverHeight} />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{mediaLabel}</Text>
        </View>
      </View>
      <Text numberOfLines={2} style={styles.title}>
        {trackInfo.title}
      </Text>
      {trackInfo.artist ? (
        <Text numberOfLines={1} style={styles.artist}>
          {trackInfo.artist}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.8,
  },
  coverWrapper: {
    borderRadius: radius.lg,
  },
  badge: {
    position: "absolute",
    left: spacing.sm,
    top: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: brand.darkBlue,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeText: {
    color: brand.lightBlue,
    fontFamily: fontFamily.bold,
    fontSize: 9,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 14,
    lineHeight: 18,
    marginTop: spacing.sm,
  },
  artist: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    marginTop: 2,
  },
});
