import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  getDisplayTrackInfo,
  getMixHref,
  getMixMediaType,
  type MixRecord,
} from "@mix/core";

import { AudioCardIcon } from "@/components/audio-card-icon";
import { MixCover } from "@/components/mix-cover";
import { SoundBars } from "@/components/sound-bars";
import { fontFamily } from "@/fonts";
import { usePlayer } from "@/lib/player";
import { getPlayerTrack } from "@/lib/player-track";
import { brand, colors, radius, spacing, withAlpha } from "@/theme";

const COMPACT_COVER_SIZE = 56;

const formatDuration = (seconds?: number | null) => {
  if (!seconds) {
    return null;
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours >= 1) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
};

export function MixCard({
  mix,
  width = 156,
  compact = false,
  showMediaBadge = false,
  squareVideoCover = false,
}: {
  mix: MixRecord;
  width?: number;
  compact?: boolean;
  showMediaBadge?: boolean;
  squareVideoCover?: boolean;
}) {
  const router = useRouter();
  const trackInfo = getDisplayTrackInfo(mix);
  const href = getMixHref(mix);
  const mediaType = getMixMediaType(mix);
  const isVideo = mediaType === "video";
  const mediaLabel = isVideo ? "Video" : "Audio";
  const duration = formatDuration(mix.duration);
  const coverHeight =
    isVideo && !squareVideoCover ? Math.round(width * (9 / 16)) : width;

  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const setTrack = usePlayer((state) => state.setTrack);
  const play = usePlayer((state) => state.play);
  const pause = usePlayer((state) => state.pause);

  const isCurrentTrack = currentTrack?.id === mix.id;
  const isCurrentlyLoading = isCurrentTrack && isLoading;
  const showBars = !isVideo && isCurrentTrack && !isCurrentlyLoading;
  const hidePlayButton = !isVideo && isCurrentTrack && !isCurrentlyLoading;
  const playLabel = isVideo
    ? `Watch ${trackInfo.title}`
    : isCurrentTrack && isPlaying
      ? `Pause ${trackInfo.title}`
      : `Play ${trackInfo.title}`;

  const handlePlayPress = async (event: { stopPropagation: () => void }) => {
    event.stopPropagation();

    if (isVideo) {
      if (href) {
        const separator = href.includes("?") ? "&" : "?";
        router.push(`${href}${separator}autoplay=1`);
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
  };

  const renderPlayButton = (diameter: number, iconSize: number) => (
    <Pressable
      accessibilityLabel={playLabel}
      accessibilityRole="button"
      onPress={handlePlayPress}
      style={[
        StyleSheet.absoluteFill,
        styles.playHitArea,
        hidePlayButton && styles.hiddenPlayButton,
      ]}
    >
      <View
        style={[
          styles.playCircle,
          { borderRadius: diameter / 2, height: diameter, width: diameter },
        ]}
      >
        {isCurrentlyLoading ? (
          <ActivityIndicator color={brand.lightBlue} size="small" />
        ) : (
          <AudioCardIcon
            color={brand.lightBlue}
            name={isCurrentTrack && isPlaying ? "pause" : "play"}
            size={iconSize}
          />
        )}
      </View>
    </Pressable>
  );

  if (compact) {
    return (
      <Pressable
        accessibilityLabel={`${trackInfo.title}${trackInfo.artist ? ` by ${trackInfo.artist}` : ""}`}
        accessibilityRole="link"
        disabled={!href}
        onPress={() => {
          if (href) {
            router.push(href);
          }
        }}
        style={({ pressed }) => [styles.compactCard, pressed && styles.pressed]}
      >
        {isCurrentTrack ? (
          <View pointerEvents="none" style={styles.compactHalo} />
        ) : null}
        <View style={styles.compactCover}>
          <MixCover
            borderRadius={radius.sm}
            height={COMPACT_COVER_SIZE}
            iconSize={48}
            mediaType={mediaType}
            mix={mix}
            width={COMPACT_COVER_SIZE}
          />
          {renderPlayButton(32, 18)}
          {showBars ? (
            <View pointerEvents="none" style={styles.barsOverlay}>
              <SoundBars height={16} isPlaying={isPlaying} scale={1.25} />
            </View>
          ) : null}
        </View>
        <View style={styles.compactInfo}>
          <Text numberOfLines={1} style={styles.compactTitle}>
            {trackInfo.title}
          </Text>
          {trackInfo.artist ? (
            <Text numberOfLines={1} style={styles.compactArtist}>
              {trackInfo.artist}
            </Text>
          ) : null}
        </View>
        {duration ? (
          <View style={styles.duration}>
            <Text style={styles.durationText}>{duration}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityLabel={`${trackInfo.title}${trackInfo.artist ? ` by ${trackInfo.artist}` : ""}`}
      accessibilityRole="link"
      disabled={!href}
      onPress={() => {
        if (href) {
          router.push(href);
        }
      }}
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}
    >
      {isCurrentTrack ? (
        <View pointerEvents="none" style={styles.halo} />
      ) : null}
      <View style={[styles.coverWrapper, { height: coverHeight, width }]}>
        <MixCover
          borderRadius={radius.sm}
          height={coverHeight}
          iconSize={64}
          mediaType={mediaType}
          mix={mix}
          width={width}
        />
        {renderPlayButton(48, 28)}
        {showBars ? (
          <View pointerEvents="none" style={styles.barsOverlay}>
            <SoundBars height={20} isPlaying={isPlaying} scale={2} />
          </View>
        ) : null}
        {showMediaBadge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{mediaLabel}</Text>
          </View>
        ) : null}
        {duration ? (
          <View style={styles.duration}>
            <Text style={styles.durationText}>{duration}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.title}>
          {trackInfo.title}
        </Text>
        {trackInfo.artist ? (
          <Text numberOfLines={1} style={styles.artist}>
            {trackInfo.artist}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.8,
  },
  halo: {
    position: "absolute",
    top: -10,
    right: -10,
    bottom: -10,
    left: -10,
    borderWidth: 2,
    borderColor: colors.muted,
    borderRadius: 10,
  },
  compactHalo: {
    position: "absolute",
    top: -8,
    right: -8,
    bottom: -8,
    left: -8,
    borderWidth: 2,
    borderColor: colors.muted,
    borderRadius: 10,
  },
  coverWrapper: {
    borderRadius: radius.sm,
    overflow: "hidden",
    backgroundColor: colors.card,
  },
  playHitArea: {
    alignItems: "center",
    justifyContent: "center",
  },
  hiddenPlayButton: {
    opacity: 0,
  },
  playCircle: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  barsOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: withAlpha(colors.background, 0.9),
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 11,
    letterSpacing: 1.76,
    textTransform: "uppercase",
  },
  duration: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: withAlpha(colors.background, 0.9),
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  durationText: {
    color: colors.foreground,
    fontFamily: fontFamily.mono,
    fontSize: 12,
  },
  info: {
    paddingVertical: spacing.md,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 20,
  },
  artist: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 1,
  },
  compactCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  compactCover: {
    borderRadius: radius.sm,
    overflow: "hidden",
    height: COMPACT_COVER_SIZE,
    width: COMPACT_COVER_SIZE,
  },
  compactInfo: {
    flex: 1,
  },
  compactTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 20,
  },
  compactArtist: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 1,
  },
});
