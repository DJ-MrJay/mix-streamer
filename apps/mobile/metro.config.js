const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Expo clears this so Metro skips Watchman's capability probe, but without
// Watchman Metro's fallback watcher stats every file it crawls and exceeds its
// own 4-minute watch timeout on slow disks.
config.resolver.useWatchman = true;

module.exports = config;
