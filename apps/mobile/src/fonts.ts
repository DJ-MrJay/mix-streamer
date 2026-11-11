import { useFonts } from "expo-font";

export const fontFamily = {
  light: "HelveticaNowDisplay-Light",
  regular: "HelveticaNowDisplay-Regular",
  bold: "HelveticaNowDisplay-Bold",
  black: "HelveticaNowDisplay-Black",
  mono: "monospace",
} as const;

export const useAppFonts = () =>
  useFonts({
    [fontFamily.light]: require("../../../public/fonts/Helvetica Now Display Light.otf"),
    [fontFamily.regular]: require("../../../public/fonts/Helvetica Now Display.otf"),
    [fontFamily.bold]: require("../../../public/fonts/Helvetica Now Display Bold.otf"),
    [fontFamily.black]: require("../../../public/fonts/Helvetica Now Display Black.otf"),
  });
