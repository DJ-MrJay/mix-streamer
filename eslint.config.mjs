import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    rules: {
      "@next/next/no-img-element": "error",
    },
  },
  {
    files: ["packages/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "next",
                "next/*",
                "react",
                "react-dom",
                "react-dom/*",
                "react-native",
                "react-native/*",
                "expo",
                "expo-*",
                "server-only",
                "node:*",
                "fs",
                "path",
                "crypto",
                "@/*",
              ],
              message:
                "@mix/core must stay platform-agnostic. Inject platform behavior through adapters.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "apps/mobile/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
