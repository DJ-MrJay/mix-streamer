import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

import { usePlayer } from "@/lib/player";
import { onAudioPlaybackStarted } from "@/lib/playback-coordination";
import { colors, radius } from "@/theme";

export function VideoPlayback({
  source,
  autoPlay,
}: {
  source: string;
  autoPlay?: boolean;
}) {
  const player = useVideoPlayer(source, (instance) => {
    instance.timeUpdateEventInterval = 1;
  });

  useEffect(() => {
    const subscription = player.addListener(
      "playingChange",
      ({ isPlaying }) => {
        if (!isPlaying) {
          return;
        }

        const audio = usePlayer.getState();
        audio.pause();
        audio.hidePlayerBar();
      },
    );

    return () => {
      subscription.remove();
    };
  }, [player]);

  useEffect(
    () =>
      onAudioPlaybackStarted(() => {
        player.pause();
      }),
    [player],
  );

  useEffect(() => {
    if (!autoPlay) {
      return;
    }

    const start = () => {
      player.play();
    };

    if (player.status === "readyToPlay") {
      start();
      return;
    }

    const subscription = player.addListener(
      "statusChange",
      ({ status }) => {
        if (status === "readyToPlay") {
          subscription.remove();
          start();
        }
      },
    );

    return () => {
      subscription.remove();
    };
  }, [autoPlay, player]);

  return (
    <View style={styles.container}>
      <VideoView
        contentFit="contain"
        nativeControls
        player={player}
        style={styles.video}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  video: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
});
