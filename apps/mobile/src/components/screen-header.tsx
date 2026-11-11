import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamily } from "@/fonts";
import { colors, radius, spacing } from "@/theme";

export function ScreenHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={12}
          onPress={onBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
      ) : null}
      <View style={styles.titleGroup}>
        <Text style={styles.eyebrow}>DJ MR. JAY</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  pressed: {
    opacity: 0.7,
  },
  backGlyph: {
    color: colors.foreground,
    fontSize: 30,
    lineHeight: 32,
    marginTop: -2,
  },
  titleGroup: {
    flex: 1,
  },
  eyebrow: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.bold,
    fontSize: 10,
    letterSpacing: 2.4,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.black,
    fontSize: 28,
    lineHeight: 32,
    marginTop: 2,
  },
  subtitle: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: spacing.xs,
  },
});
