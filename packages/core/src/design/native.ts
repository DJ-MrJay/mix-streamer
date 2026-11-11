import type { ThemeColors } from "./tokens";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const gammaEncode = (value: number) =>
  value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;

const OKLCH_PATTERN =
  /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/i;

type OklchColor = {
  lightness: number;
  chroma: number;
  hue: number;
  alpha: number;
};

const parseOklch = (value: string): OklchColor | null => {
  const match = OKLCH_PATTERN.exec(value.trim());

  if (!match) {
    return null;
  }

  const [, lightnessText, lightnessPercent, chromaText, chromaPercent, hueText, alphaText, alphaPercent] =
    match;
  const lightness = Number(lightnessText) / (lightnessPercent ? 100 : 1);
  const chroma = Number(chromaText) / (chromaPercent ? 100 : 1);
  const hue = Number(hueText);
  const alpha =
    alphaText === undefined
      ? 1
      : Number(alphaText) / (alphaPercent ? 100 : 1);

  if (![lightness, chroma, hue, alpha].every(Number.isFinite)) {
    return null;
  }

  return { lightness, chroma, hue, alpha };
};

const formatAlpha = (alpha: number) => `${Number(alpha.toFixed(3))}`;

// React Native only understands rgb/rgba/hex colors, so oklch design tokens
// are converted through OKLab into sRGB at the platform boundary.
export const toNativeColor = (color: string): string => {
  const oklch = parseOklch(color);

  if (!oklch) {
    return color.trim();
  }

  const hueRadians = (oklch.hue * Math.PI) / 180;
  const a = oklch.chroma * Math.cos(hueRadians);
  const b = oklch.chroma * Math.sin(hueRadians);

  const l = oklch.lightness + 0.3963377774 * a + 0.2158037573 * b;
  const m = oklch.lightness - 0.1055613458 * a - 0.0638541728 * b;
  const s = oklch.lightness - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l ** 3;
  const m3 = m ** 3;
  const s3 = s ** 3;

  const red = gammaEncode(
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
  );
  const green = gammaEncode(
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
  );
  const blue = gammaEncode(
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  );

  const channels = [red, green, blue].map((channel) =>
    Math.round(clamp(channel, 0, 1) * 255),
  );

  if (oklch.alpha >= 1) {
    return `rgb(${channels.join(", ")})`;
  }

  return `rgba(${channels.join(", ")}, ${formatAlpha(clamp(oklch.alpha, 0, 1))})`;
};

export type NativeColorPalette = Record<keyof ThemeColors, string>;

export const createNativeColorPalette = (
  colors: ThemeColors,
): NativeColorPalette =>
  Object.fromEntries(
    Object.entries(colors).map(([token, value]) => [token, toNativeColor(value)]),
  ) as NativeColorPalette;

export const toNativePixels = (value: string, rootFontSize = 16): number => {
  const match = /^(-?\d*\.?\d+)(rem|px)?$/.exec(value.trim());

  if (!match) {
    return 0;
  }

  const size = Number(match[1]);
  return match[2] === "rem" ? size * rootFontSize : size;
};
