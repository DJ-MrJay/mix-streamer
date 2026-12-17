import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AudioCardIcon } from "@/components/audio-card-icon";
import { MixCover } from "@/components/mix-cover";
import { fontFamily } from "@/fonts";
import { usePlayer } from "@/lib/player";
import { brand, colors, layout, radius, spacing } from "@/theme";

const TIME_LABEL_WIDTH = 34;

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${remaining
      .toString()
      .padStart(2, "0")}`;
  }

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
};

export function PlayerBar({ bottomInset }: { bottomInset: number }) {
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const currentTime = usePlayer((state) => state.currentTime);
  const duration = usePlayer((state) => state.duration);
  const error = usePlayer((state) => state.error);
  const toggle = usePlayer((state) => state.toggle);
  const seek = usePlayer((state) => state.seek);

  const [progressWidth, setProgressWidth] = useState(0);
  const pressLocationRef = useRef<number | null>(null);

  if (!currentTrack) {
    return null;
  }

  const progress =
    Number.isFinite(duration) && duration > 0
      ? Math.min(1, Math.max(0, currentTime / duration))
      : 0;
  const subtitle = error ?? currentTrack.artist ?? "DJ Mr. Jay";
  const playLabel = isPlaying
    ? `Pause ${currentTrack.title}`
    : `Play ${currentTrack.title}`;

  return (
    <View
      style={[
        styles.bar,
        { height: layout.playerBarHeight + bottomInset, paddingBottom: bottomInset },
      ]}
    >
      <View style={styles.row}>
        <MixCover
          borderRadius={radius.sm}
          height={44}
          mix={{
            id: currentTrack.id,
            cover_image_url: currentTrack.cover_image_url,
            media_type: currentTrack.media_type,
          }}
          width={44}
        />
        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.title}>
            {currentTrack.title}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.subtitle, error ? styles.error : null]}
          >
            {subtitle}
          </Text>
        </View>
        <Pressable
          accessibilityLabel={playLabel}
          accessibilityRole="button"
          onPress={() => {
            void toggle();
          }}
          style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
        >
          {isLoading ? (
            <ActivityIndicator color={brand.darkBlue} size="small" />
          ) : (
            <AudioCardIcon
              color={brand.darkBlue}
              name={isPlaying ? "pause" : "play"}
              size={16}
            />
          )}
        </Pressable>
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.time}>{formatTime(currentTime)}</Text>
        <Pressable
          accessibilityLabel="Seek in mix"
          accessibilityRole="adjustable"
          onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
          onPressIn={(event) => {
            const { locationX } = event.nativeEvent;
            pressLocationRef.current = Number.isFinite(locationX)
              ? locationX
              : null;
          }}
          onPress={(event) => {
            // Web invokes onPress from a raw click event, which lacks
            // `locationX`, so fall back to the position captured on press-in.
            const locationX =
              pressLocationRef.current ?? event.nativeEvent.locationX;
            pressLocationRef.current = null;

            if (
              !Number.isFinite(locationX) ||
              !progressWidth ||
              !Number.isFinite(duration) ||
              duration <= 0
            ) {
              return;
            }

            const ratio = Math.min(
              1,
              Math.max(0, locationX / progressWidth),
            );
            seek(ratio * duration);
          }}
          style={styles.progressHitArea}
        >
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>
        </Pressable>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
    paddingTop: 6,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    height: 44,
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  subtitle: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    marginTop: 1,
  },
  error: {
    color: colors.destructive,
  },
  playButton: {
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: brand.lightBlue,
  },
  pressed: {
    opacity: 0.75,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: 22,
  },
  time: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.mono,
    fontSize: 10,
    width: TIME_LABEL_WIDTH,
    textAlign: "center",
  },
  progressHitArea: {
    flex: 1,
    height: 22,
    justifyContent: "center",
  },
  progressTrack: {
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: brand.lightBlue,
  },
});
