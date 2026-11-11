import { useMemo } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import {
  findSharedMixDescription,
  getDisplayTrackInfo,
  getMixMediaType,
  type MixMediaType,
} from "@mix/core";

import { DetailPlayButton } from "@/components/detail-play-button";
import { MixCover } from "@/components/mix-cover";
import { ScreenHeader } from "@/components/screen-header";
import { ScreenShell } from "@/components/screen-shell";
import { StateMessage } from "@/components/state-message";
import { VideoPlayback } from "@/components/video-playback";
import { fontFamily } from "@/fonts";
import { getStreamUrl, usePlayer } from "@/lib/player";
import { getPlayerTrack } from "@/lib/player-track";
import { useMixes } from "@/providers/mixes-provider";
import { colors, radius, spacing } from "@/theme";

const MAX_CONTENT_WIDTH = 720;

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
};

export function MixDetailScreen({
  slug,
  mediaType,
  autoPlay = false,
}: {
  slug: string;
  mediaType: MixMediaType;
  autoPlay?: boolean;
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { mixes, tracklistEntriesBySlug, isLoading, error, refresh } =
    useMixes();
  const playFromTrack = usePlayer((state) => state.playFromTrack);

  const mix = useMemo(
    () =>
      mixes.find(
        (candidate) =>
          candidate.slug === slug && getMixMediaType(candidate) === mediaType,
      ) ?? null,
    [mixes, mediaType, slug],
  );

  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const coverSize = Math.min(contentWidth - spacing.lg * 2, 260);
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const trackInfo = mix ? getDisplayTrackInfo(mix) : null;
  const playerTrack = mix ? getPlayerTrack(mix) : null;
  const description = mix ? findSharedMixDescription(mix, mixes) : null;
  const tracklist = slug ? (tracklistEntriesBySlug[slug] ?? []) : [];
  const metadataParts = mix
    ? [
        mediaType === "video" ? "Video" : "Audio",
        mix.year ? `${mix.year}` : null,
        mix.genre?.length ? mix.genre.join(", ") : null,
        mix.duration ? formatDuration(mix.duration) : null,
      ].filter((part): part is string => Boolean(part))
    : [];

  return (
    <ScreenShell>
      <ScreenHeader
        onBack={goBack}
        title={mediaType === "video" ? "Video mix" : "Audio mix"}
      />
      {error && !mixes.length ? (
        <StateMessage
          actionLabel="Try again"
          description={error}
          onAction={refresh}
          title="Mixes could not be loaded"
        />
      ) : isLoading && !mixes.length ? (
        <StateMessage isLoading title="Loading mix…" />
      ) : !mix || !trackInfo || !playerTrack ? (
        <StateMessage
          actionLabel="Back to home"
          description="This mix may have been unpublished or moved."
          onAction={() => router.replace("/")}
          title="Mix not found"
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { width: contentWidth, alignSelf: "center" },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            {mix.cover_image_url ? (
              <Image
                accessibilityIgnoresInvertColors
                blurRadius={30}
                source={{ uri: mix.cover_image_url }}
                style={[styles.absoluteFill, styles.heroImage]}
              />
            ) : null}
            <View style={[styles.absoluteFill, styles.heroShade]} />
            <View style={styles.heroContent}>
              <MixCover mix={mix} width={coverSize} height={coverSize} />
              <Text style={styles.title}>{trackInfo.title}</Text>
              {trackInfo.artist ? (
                <Text style={styles.artist}>{trackInfo.artist}</Text>
              ) : null}
              <Text style={styles.metadata}>{metadataParts.join(" • ")}</Text>
              {mediaType === "audio" ? (
                <View style={styles.actions}>
                  <DetailPlayButton track={playerTrack} />
                </View>
              ) : null}
            </View>
          </View>

          {mediaType === "video" ? (
            <VideoPlayback
              autoPlay={autoPlay}
              source={getStreamUrl(playerTrack)}
            />
          ) : null}

          {description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About this mix</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tracklist</Text>
            {tracklist.length ? (
              <View style={styles.tracklist}>
                {tracklist.map((entry) => {
                  const jumpTime =
                    mediaType === "audio" ? entry.startTimeSeconds : null;
                  const rowContent = (
                    <>
                      <Text style={styles.trackPosition}>
                        {entry.position.toString().padStart(2, "0")}
                      </Text>
                      <Text style={styles.trackLabel}>{entry.label}</Text>
                      {entry.startTimeSeconds !== null ? (
                        <Text style={styles.trackTime}>
                          {formatDuration(entry.startTimeSeconds)}
                        </Text>
                      ) : null}
                    </>
                  );
                  const rowKey = `${entry.position}-${entry.label}`;

                  return jumpTime !== null ? (
                    <Pressable
                      accessibilityLabel={`Play from ${entry.label}`}
                      accessibilityRole="button"
                      key={rowKey}
                      onPress={() => {
                        void playFromTrack(playerTrack, jumpTime);
                      }}
                      style={({ pressed }) => [
                        styles.trackRow,
                        pressed && styles.trackRowPressed,
                      ]}
                    >
                      {rowContent}
                    </Pressable>
                  ) : (
                    <View key={rowKey} style={styles.trackRow}>
                      {rowContent}
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.emptyTracklist}>
                Tracklist not available yet.
              </Text>
            )}
          </View>
        </ScrollView>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: spacing.xxl,
  },
  absoluteFill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  hero: {
    overflow: "hidden",
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  heroImage: {
    opacity: 0.35,
  },
  heroShade: {
    backgroundColor: colors.background,
    opacity: 0.82,
  },
  heroContent: {
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.black,
    fontSize: 26,
    lineHeight: 31,
    marginTop: spacing.lg,
    textAlign: "center",
  },
  artist: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    marginTop: spacing.xs,
    textAlign: "center",
  },
  metadata: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.4,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    marginTop: spacing.lg,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  sectionTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 18,
    marginBottom: spacing.md,
  },
  description: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 22,
  },
  tracklist: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: "hidden",
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  trackRowPressed: {
    backgroundColor: colors.muted,
  },
  trackPosition: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.mono,
    fontSize: 11,
    minWidth: 20,
  },
  trackLabel: {
    color: colors.foreground,
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  trackTime: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.mono,
    fontSize: 11,
  },
  emptyTracklist: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
  },
});
