import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fontFamily } from "@/fonts";
import { colors, brand, radius, spacing } from "@/theme";

export function StateMessage({
  title,
  description,
  isLoading = false,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  isLoading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.container}>
      {isLoading ? (
        <ActivityIndicator color={brand.lightBlue} size="small" />
      ) : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.bold,
    fontSize: 16,
    textAlign: "center",
  },
  description: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  button: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: brand.lightBlue,
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: brand.lightBlue,
    fontFamily: fontFamily.bold,
    fontSize: 13,
  },
});
