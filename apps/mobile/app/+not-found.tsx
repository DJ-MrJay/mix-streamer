import { StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";

import { ScreenShell } from "@/components/screen-shell";
import { fontFamily } from "@/fonts";
import { brand, colors, spacing } from "@/theme";

export default function NotFoundRoute() {
  return (
    <ScreenShell>
      <View style={styles.container}>
        <Text style={styles.title}>Page not found</Text>
        <Text style={styles.description}>
          The page you were looking for is not part of this app.
        </Text>
        <Link href="/" style={styles.link}>
          Back to mixes
        </Link>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.black,
    fontSize: 24,
  },
  description: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    textAlign: "center",
  },
  link: {
    color: brand.lightBlue,
    fontFamily: fontFamily.bold,
    fontSize: 14,
    marginTop: spacing.md,
  },
});
