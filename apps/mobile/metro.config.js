const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Expo clears this so Metro skips Watchman's capability probe, but without
// Watchman Metro's fallback watcher stats every file it crawls and exceeds its
// own 4-minute watch timeout on slow disks.
config.resolver.useWatchman = true;

config.transformer.babelTransformerPath = require.resolve(
  "react-native-svg-transformer/expo",
);

config.resolver.assetExts = config.resolver.assetExts.filter(
  (ext) => ext !== "svg",
);
config.resolver.sourceExts = Array.from(
  new Set([...config.resolver.sourceExts, "svg"]),
);

module.exports = config;
