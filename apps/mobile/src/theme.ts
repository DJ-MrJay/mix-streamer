import {
  brandColors,
  createNativeColorPalette,
  darkThemeColors,
  layoutTokens,
  radiusTokens,
  toNativePixels,
} from "@mix/core";

export const colors = createNativeColorPalette(darkThemeColors);

export const brand = {
  lightBlue: brandColors.lightBlue,
  darkBlue: brandColors.darkBlue,
};

const baseRadius = toNativePixels(radiusTokens.base);

export const radius = {
  sm: Math.round(baseRadius * 0.6),
  md: Math.round(baseRadius * 0.8),
  lg: baseRadius,
  xl: Math.round(baseRadius * 1.4),
  full: 9999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const layout = {
  playerBarHeight: toNativePixels(layoutTokens.playerBarHeight),
  gutter: spacing.lg,
};
