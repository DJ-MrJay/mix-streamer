import {
  brandColors,
  darkThemeColors,
  fontTokens,
  layoutTokens,
  lightThemeColors,
  radiusTokens,
  type ThemeColors,
} from "./tokens";

// camelCase token keys map to the kebab-case CSS variables the web theme uses.
const toCssVariableName = (token: string) =>
  token.replace(/([a-z])([A-Z0-9])/g, "$1-$2").toLowerCase();

const renderColorVariables = (colors: ThemeColors) =>
  Object.entries(colors)
    .map(([token, value]) => `--${toCssVariableName(token)}: ${value};`)
    .join("");

const renderTheme = (selector: string, colors: ThemeColors) =>
  `${selector}{${renderColorVariables(colors)}}`;

export const createThemeCss = () =>
  [
    `:root{--my-light-blue: ${brandColors.lightBlue};--my-dark-blue: ${brandColors.darkBlue};--player-bar-height: ${layoutTokens.playerBarHeight};--radius: ${radiusTokens.base};${fontTokens.mono.cssVariable}: ${fontTokens.mono.stack.join(", ")};}`,
    renderTheme(":root", lightThemeColors),
    renderTheme(".dark", darkThemeColors),
  ].join("\n");
