import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import type { PlayerTrack } from "@mix/core";

import { PlayPauseGlyph } from "@/components/play-pause-glyph";
import { fontFamily } from "@/fonts";
import { usePlayer } from "@/lib/player";
import { brand, radius, spacing } from "@/theme";

export function DetailPlayButton({ track }: { track: PlayerTrack }) {
  const currentTrackId = usePlayer((state) => state.currentTrack?.id ?? null);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const setTrack = usePlayer((state) => state.setTrack);
  const play = usePlayer((state) => state.play);
  const pause = usePlayer((state) => state.pause);

  const isCurrent = currentTrackId === track.id;
  const isCurrentLoading = isCurrent && isLoading;
  const label =
    isCurrent && isPlaying ? "Pause mix" : isCurrent ? "Resume mix" : "Play mix";
  const text = isCurrent && isPlaying ? "Pause" : isCurrent ? "Resume" : "Play";

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={isCurrentLoading}
      onPress={async () => {
        if (isCurrent && isPlaying) {
          pause();
          return;
        }

        if (isCurrent) {
          await play();
          return;
        }

        await setTrack(track, { autoplay: true });
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {isCurrentLoading ? (
        <ActivityIndicator color={brand.darkBlue} size="small" />
      ) : (
        <PlayPauseGlyph
          color={brand.darkBlue}
          size={16}
          state={isCurrent && isPlaying ? "pause" : "play"}
        />
      )}
      <Text style={styles.label}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: brand.lightBlue,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    color: brand.darkBlue,
    fontFamily: fontFamily.bold,
    fontSize: 14,
  },
});
