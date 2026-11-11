export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  border: string;
  input: string;
  ring: string;
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  chart5: string;
  sidebar: string;
  sidebarForeground: string;
  sidebarPrimary: string;
  sidebarPrimaryForeground: string;
  sidebarAccent: string;
  sidebarAccentForeground: string;
  sidebarBorder: string;
  sidebarRing: string;
}

export const brandColors = {
  lightBlue: "#009fe3",
  darkBlue: "#161c2a",
} as const;

export const lightThemeColors: ThemeColors = {
  background: "oklch(1 0 0)",
  foreground: "oklch(0.2275 0.0288 266.27)",
  card: "oklch(0.95 0 0)",
  cardForeground: "oklch(0.2275 0.0288 266.27)",
  popover: "oklch(1 0 0)",
  popoverForeground: "oklch(0.2275 0.0288 266.27)",
  primary: "oklch(0.205 0 0)",
  primaryForeground: "oklch(0.985 0 0)",
  secondary: "oklch(0.9 0 0)",
  secondaryForeground: "oklch(0.205 0 0)",
  muted: "oklch(0.9 0 0)",
  mutedForeground: "oklch(0.556 0 0)",
  accent: "oklch(0.9 0 0)",
  accentForeground: "oklch(0.205 0 0)",
  destructive: "oklch(0.577 0.245 27.325)",
  border: "oklch(0.922 0 0)",
  input: "oklch(0.922 0 0)",
  ring: "oklch(0.708 0 0)",
  chart1: "oklch(0.87 0 0)",
  chart2: "oklch(0.556 0 0)",
  chart3: "oklch(0.439 0 0)",
  chart4: "oklch(0.371 0 0)",
  chart5: "oklch(0.269 0 0)",
  sidebar: "oklch(0.985 0 0)",
  sidebarForeground: "oklch(0.2275 0.0288 266.27)",
  sidebarPrimary: "oklch(0.205 0 0)",
  sidebarPrimaryForeground: "oklch(0.985 0 0)",
  sidebarAccent: "oklch(0.9 0 0)",
  sidebarAccentForeground: "oklch(0.205 0 0)",
  sidebarBorder: "oklch(0.922 0 0)",
  sidebarRing: "oklch(0.708 0 0)",
};

export const darkThemeColors: ThemeColors = {
  background: "oklch(0.145 0 0)",
  foreground: "oklch(0.985 0 0)",
  card: "oklch(0.205 0 0)",
  cardForeground: "oklch(0.985 0 0)",
  popover: "oklch(0.205 0 0)",
  popoverForeground: "oklch(0.985 0 0)",
  primary: "oklch(0.922 0 0)",
  primaryForeground: "oklch(0.205 0 0)",
  secondary: "oklch(0.269 0 0)",
  secondaryForeground: "oklch(0.985 0 0)",
  muted: "oklch(0.269 0 0)",
  mutedForeground: "oklch(0.708 0 0)",
  accent: "oklch(0.269 0 0)",
  accentForeground: "oklch(0.985 0 0)",
  destructive: "oklch(0.704 0.191 22.216)",
  border: "oklch(1 0 0 / 10%)",
  input: "oklch(1 0 0 / 15%)",
  ring: "oklch(0.556 0 0)",
  chart1: "oklch(0.87 0 0)",
  chart2: "oklch(0.556 0 0)",
  chart3: "oklch(0.439 0 0)",
  chart4: "oklch(0.371 0 0)",
  chart5: "oklch(0.269 0 0)",
  sidebar: "oklch(0.205 0 0)",
  sidebarForeground: "oklch(0.985 0 0)",
  sidebarPrimary: "oklch(0.488 0.243 264.376)",
  sidebarPrimaryForeground: "oklch(0.985 0 0)",
  sidebarAccent: "oklch(0.269 0 0)",
  sidebarAccentForeground: "oklch(0.985 0 0)",
  sidebarBorder: "oklch(1 0 0 / 10%)",
  sidebarRing: "oklch(0.556 0 0)",
};

export const fontTokens = {
  display: {
    cssVariable: "--font-helvetica-now-display",
    family: "Helvetica Now Display",
    weights: {
      light: "300",
      regular: "400",
      bold: "700",
      black: "900",
    },
    files: {
      light: "Helvetica Now Display Light.otf",
      regular: "Helvetica Now Display.otf",
      bold: "Helvetica Now Display Bold.otf",
      black: "Helvetica Now Display Black.otf",
    },
    fallback: ["Segoe UI", "system-ui", "sans-serif"],
  },
  mono: {
    cssVariable: "--font-app-mono",
    family: "SFMono-Regular",
    stack: [
      '"SFMono-Regular"',
      "ui-monospace",
      "SFMono-Regular",
      "Menlo",
      "Monaco",
      "Consolas",
      '"Liberation Mono"',
      "monospace",
    ],
  },
} as const;

export const layoutTokens = {
  playerBarHeight: "4.5rem",
} as const;

export const radiusTokens = {
  base: "0.625rem",
} as const;
