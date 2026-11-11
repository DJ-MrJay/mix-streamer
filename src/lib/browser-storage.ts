import type { KeyValueStorage } from "@mix/core";

const canUseBrowserStorage = () =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

export const browserStorage: KeyValueStorage = {
  getItem: (key) => {
    if (!canUseBrowserStorage()) {
      return null;
    }

    return window.localStorage.getItem(key);
  },
  setItem: (key, value) => {
    if (!canUseBrowserStorage()) {
      return;
    }

    window.localStorage.setItem(key, value);
  },
  removeItem: (key) => {
    if (!canUseBrowserStorage()) {
      return;
    }

    window.localStorage.removeItem(key);
  },
};
