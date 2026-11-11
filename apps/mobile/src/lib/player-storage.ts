import AsyncStorage from "@react-native-async-storage/async-storage";

import type { KeyValueStorage } from "@mix/core";

const PLAYER_STORAGE_PREFIX = "mix-streamer-";

export type MobilePlayerStorage = KeyValueStorage & {
  hydrate: () => Promise<void>;
};

/**
 * The core player store is synchronous, so persisted values are mirrored into
 * memory and flushed to AsyncStorage in the background.
 */
export const createMobilePlayerStorage = (): MobilePlayerStorage => {
  const values = new Map<string, string>();

  return {
    hydrate: async () => {
      try {
        const keys = (await AsyncStorage.getAllKeys()).filter((key) =>
          key.startsWith(PLAYER_STORAGE_PREFIX),
        );

        if (!keys.length) {
          return;
        }

        const entries = await AsyncStorage.multiGet(keys);

        for (const [key, value] of entries) {
          if (typeof value === "string") {
            values.set(key, value);
          }
        }
      } catch (error) {
        console.error("Failed to hydrate player storage:", error);
      }
    },
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
      void AsyncStorage.setItem(key, value).catch((error) => {
        console.error("Failed to persist player value:", error);
      });
    },
    removeItem: (key) => {
      values.delete(key);
      void AsyncStorage.removeItem(key).catch((error) => {
        console.error("Failed to remove persisted player value:", error);
      });
    },
  };
};
