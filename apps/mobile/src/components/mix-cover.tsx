import { Image, StyleSheet, Text, View } from "react-native";

import { fontFamily } from "@/fonts";
import { colors, radius } from "@/theme";
import type { MixRecord } from "@mix/core";

export function MixCover({
  mix,
  width,
  height = width,
  borderRadius = radius.lg,
}: {
  mix: Pick<MixRecord, "cover_image_url">;
  width: number;
  height?: number;
  borderRadius?: number;
}) {
  if (mix.cover_image_url) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri: mix.cover_image_url }}
        style={{ width, height, borderRadius }}
      />
    );
  }

  return (
    <View style={[styles.fallback, { width, height, borderRadius }]}>
      <Text style={[styles.fallbackText, { fontSize: width * 0.28 }]}>DJ</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackText: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.black,
    letterSpacing: 1,
  },
});
