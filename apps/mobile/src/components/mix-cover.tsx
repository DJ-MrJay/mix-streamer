import { LinearGradient } from "expo-linear-gradient";
import { MusicNotesSimpleIcon, VideoCameraIcon } from "phosphor-react-native";
import { Image, StyleSheet } from "react-native";

import type { MixMediaType } from "@mix/core";

import { colors, radius } from "@/theme";

const FALLBACK_ICON_COLOR = "rgba(255, 255, 255, 0.35)";

const getFallbackGradient = (id: string) => {
  const hash = id
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hue = hash % 360;

  return [
    `hsl(${hue}, 70%, 44%)`,
    `hsl(${(hue + 40) % 360}, 72%, 34%)`,
  ] as const;
};

export function MixCover({
  mix,
  width,
  height = width,
  borderRadius = radius.lg,
  mediaType,
  iconSize,
}: {
  mix: {
    id?: string;
    cover_image_url?: string | null;
    media_type?: MixMediaType | null;
  };
  width: number;
  height?: number;
  borderRadius?: number;
  mediaType?: MixMediaType;
  iconSize?: number;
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

  const resolvedMediaType = mediaType ?? mix.media_type ?? "audio";
  const Icon =
    resolvedMediaType === "video" ? VideoCameraIcon : MusicNotesSimpleIcon;

  return (
    <LinearGradient
      colors={getFallbackGradient(mix.id ?? "")}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={[
        styles.fallback,
        { width, height, borderRadius, backgroundColor: colors.card },
      ]}
    >
      <Icon
        color={FALLBACK_ICON_COLOR}
        size={iconSize ?? Math.round(Math.min(width, height) * 0.42)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
});
