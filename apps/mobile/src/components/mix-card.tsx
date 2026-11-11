import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  getDisplayTrackInfo,
  getMixHref,
  getMixMediaType,
  type MixRecord,
} from "@mix/core";

import { MixCover } from "@/components/mix-cover";
import { PlayPauseGlyph } from "@/components/play-pause-glyph";
import { fontFamily } from "@/fonts";
import { usePlayer } from "@/lib/player";
import { getPlayerTrack } from "@/lib/player-track";
import { brand, colors, radius, spacing } from "@/theme";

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
  const isVideo = mediaType === "video";
  const mediaLabel = isVideo ? "Video" : "Audio";
  const coverHeight = isVideo ? Math.round(width * (9 / 16)) : width;

  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const setTrack = usePlayer((state) => state.setTrack);
  const play = usePlayer((state) => state.play);
  const pause = usePlayer((state) => state.pause);

  const isCurrentTrack = currentTrack?.id === mix.id;
  const isCurrentlyLoading = isCurrentTrack && isLoading;
  const playLabel = isVideo
    ? `Watch ${trackInfo.title}`
    : isCurrentTrack && isPlaying
      ? `Pause ${trackInfo.title}`
      : `Play ${trackInfo.title}`;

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
        <Pressable
          accessibilityLabel={playLabel}
          accessibilityRole="button"
          onPress={async (event) => {
            event.stopPropagation();

            if (isVideo) {
              if (href) {
                router.push(`${href}?autoplay=1`);
              }

              return;
            }

            if (isCurrentTrack && isPlaying) {
              pause();
            } else if (isCurrentTrack) {
              await play();
            } else {
              await setTrack(getPlayerTrack(mix), { autoplay: true });
            }
          }}
          style={({ pressed }) => [
            styles.playButton,
            pressed && styles.pressed,
          ]}
        >
          {isCurrentlyLoading ? (
            <ActivityIndicator color={brand.darkBlue} size="small" />
          ) : (
            <PlayPauseGlyph
              color={brand.darkBlue}
              size={14}
              state={isCurrentTrack && isPlaying ? "pause" : "play"}
            />
          )}
        </Pressable>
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
  playButton: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: brand.lightBlue,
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
