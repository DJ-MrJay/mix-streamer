import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import type { MixRecord } from "@mix/core";

import { fontFamily } from "@/fonts";
import { colors, spacing } from "@/theme";

import { MixCard } from "./mix-card";

export function MixCarousel({
  title,
  mixes,
  showAllHref,
}: {
  title: string;
  mixes: MixRecord[];
  showAllHref?: string;
}) {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {showAllHref ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.push(showAllHref)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        contentContainerStyle={styles.row}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {mixes.map((mix) => (
          <MixCard key={mix.id} mix={mix} showMediaBadge squareVideoCover />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 18,
  },
  seeAll: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  row: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
