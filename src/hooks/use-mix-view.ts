"use client";

import { useSyncExternalStore } from "react";

import type { MixMediaType } from "@/types/mix";

export type MixView = "grid" | "list";

const defaultMixView: MixView = "grid";
const mixViewChangeEvent = "mix-view-change";
const fallbackMixViews = new Map<string, MixView>();

const isMixView = (value: string | null): value is MixView =>
  value === "grid" || value === "list";

const getMixViewStorageKey = (mediaType: MixMediaType) =>
  `mix-view:${mediaType}`;

const readStoredMixView = (mediaType: MixMediaType): MixView => {
  const storageKey = getMixViewStorageKey(mediaType);

  if (typeof window === "undefined") {
    return defaultMixView;
  }

  try {
    const saved = window.localStorage.getItem(storageKey);

    if (isMixView(saved)) {
      return saved;
    }
  } catch {}

  return fallbackMixViews.get(storageKey) ?? defaultMixView;
};

const subscribeToMixViewChanges = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("mix-view:")) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(mixViewChangeEvent, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(mixViewChangeEvent, onStoreChange);
  };
};

export const writeStoredMixView = (mediaType: MixMediaType, view: MixView) => {
  const storageKey = getMixViewStorageKey(mediaType);
  fallbackMixViews.set(storageKey, view);

  try {
    window.localStorage.setItem(storageKey, view);
  } catch {}

  window.dispatchEvent(new Event(mixViewChangeEvent));
};

const getServerMixView = () => defaultMixView;

export const useStoredMixView = (mediaType: MixMediaType) =>
  useSyncExternalStore(
    subscribeToMixViewChanges,
    () => readStoredMixView(mediaType),
    getServerMixView,
  );
