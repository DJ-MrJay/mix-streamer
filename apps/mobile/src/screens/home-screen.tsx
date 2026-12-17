import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createMixSearchIndex,
  getHomeMixSections,
  normalizeSearchText,
  searchMixes,
} from "@mix/core";

import { heroImage } from "@/assets";
import { MixCard } from "@/components/mix-card";
import { MixCarousel } from "@/components/mix-carousel";
import { ScreenShell } from "@/components/screen-shell";
import { StateMessage } from "@/components/state-message";
import { fontFamily } from "@/fonts";
import { useMixes } from "@/providers/mixes-provider";
import { brand, colors, radius, spacing } from "@/theme";

export function HomeScreen() {
  const { mixes, tracklistsBySlug, isLoading, error, refresh } = useMixes();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const sections = useMemo(() => getHomeMixSections(mixes, 0), [mixes]);
  const searchIndex = useMemo(
    () => createMixSearchIndex(mixes, tracklistsBySlug),
    [mixes, tracklistsBySlug],
  );
  const normalizedQuery = normalizeSearchText(query);
  const searchResults = useMemo(
    () =>
      normalizedQuery ? searchMixes(searchIndex, normalizedQuery) : [],
    [normalizedQuery, searchIndex],
  );

  const toggleSearch = () => {
    setIsSearchOpen((isOpen) => {
      if (isOpen) {
        setQuery("");
      }

      return !isOpen;
    });
  };

  return (
    <ScreenShell>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brandEyebrow}>THE INCREDIBLE</Text>
            <Text style={styles.brandTitle}>DJ Mr. Jay</Text>
          </View>
          <Pressable
            accessibilityLabel={isSearchOpen ? "Close search" : "Search mixes"}
            accessibilityRole="button"
            onPress={toggleSearch}
            style={({ pressed }) => [
              styles.searchButton,
              isSearchOpen && styles.searchButtonActive,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.searchButtonText,
                isSearchOpen && styles.searchButtonTextActive,
              ]}
            >
              {isSearchOpen ? "Close" : "Search"}
            </Text>
          </Pressable>
        </View>

        {isSearchOpen ? (
          <View style={styles.searchField}>
            <TextInput
              accessibilityLabel="Search mixes and tracklists"
              autoFocus
              onChangeText={setQuery}
              placeholder="Search mixes, artists, tracklists…"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="search"
              style={styles.searchInput}
              value={query}
            />
          </View>
        ) : null}

        <View style={styles.hero}>
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={heroImage}
            style={styles.absoluteFill}
          />
          <View style={[styles.absoluteFill, styles.heroShade]} />
          <View style={styles.heroContent}>
            <Text style={styles.heroEyebrow}>The Incredible</Text>
            <Text style={styles.heroTitle}>DJ Mr. Jay Mixtapes</Text>
            <Text style={styles.heroCopy}>
              Curated mixes for the drive, the dance floor, and every moment
              that calls for the perfect next track.
            </Text>
          </View>
        </View>

        {error && !mixes.length ? (
          <StateMessage
            actionLabel="Try again"
            description={error}
            onAction={refresh}
            title="Mixes could not be loaded"
          />
        ) : isLoading && !mixes.length ? (
          <StateMessage isLoading title="Loading mixes…" />
        ) : normalizedQuery ? (
          <View style={styles.searchResults}>
            <Text style={styles.resultsLabel}>
              {searchResults.length} result
              {searchResults.length === 1 ? "" : "s"} for “{query.trim()}”
            </Text>
            {searchResults.length ? (
              searchResults.map((mix) => (
                <MixCard compact key={mix.id} mix={mix} />
              ))
            ) : (
              <StateMessage
                description="Try a different artist, genre, or track name."
                title="No mixes found"
              />
            )}
          </View>
        ) : (
          sections.map((section) => (
            <MixCarousel
              key={section.id}
              mixes={section.mixes}
              showAllHref={section.showAllHref}
              title={section.title}
            />
          ))
        )}
      </ScrollView>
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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  brandEyebrow: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 10,
    letterSpacing: 2.4,
  },
  brandTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.black,
    fontSize: 24,
    marginTop: 2,
  },
  searchButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchButtonActive: {
    borderColor: brand.lightBlue,
  },
  pressed: {
    opacity: 0.7,
  },
  searchButtonText: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 12,
  },
  searchButtonTextActive: {
    color: brand.lightBlue,
  },
  searchField: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  searchInput: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  hero: {
    height: 360,
    overflow: "hidden",
    justifyContent: "flex-end",
    marginTop: spacing.sm,
  },
  heroShade: {
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  heroContent: {
    padding: spacing.lg,
  },
  heroEyebrow: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 10,
    letterSpacing: 2.4,
    textTransform: "uppercase",
  },
  heroTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.black,
    fontSize: 32,
    lineHeight: 36,
    marginTop: spacing.sm,
  },
  heroCopy: {
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
    maxWidth: 420,
  },
  searchResults: {
    marginTop: spacing.lg,
  },
  resultsLabel: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 12,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
});
