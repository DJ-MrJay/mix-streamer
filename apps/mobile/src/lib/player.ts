import { setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { AppState } from "react-native";
import { useStore } from "zustand";

import {
  createPlayerStore,
  type PlayerState,
  type PlayerStore,
  type PlayerTrack,
} from "@mix/core";

import { createExpoAudioMediaAdapter } from "@/lib/expo-audio-media-adapter";
import { notifyAudioPlaybackStarted } from "@/lib/playback-coordination";
import { createMobilePlayerStorage } from "@/lib/player-storage";

export type MobilePlayerState = PlayerState<AudioPlayer>;

const DEFAULT_STREAM_BASE_URL = "https://dj.mrjay.co.ke";
const STREAM_BASE_URL = (
  process.env.EXPO_PUBLIC_STREAM_BASE_URL ?? DEFAULT_STREAM_BASE_URL
).replace(/\/+$/, "");

export const getStreamUrl = (track: PlayerTrack) =>
  `${STREAM_BASE_URL}/api/stream/${track.id}`;

let playerStore: PlayerStore<AudioPlayer> | null = null;

export const getPlayerStore = () => {
  if (!playerStore) {
    throw new Error("The player store has not been initialized.");
  }

  return playerStore;
};

export const initializePlayer = async () => {
  if (playerStore) {
    return playerStore;
  }

  const storage = createMobilePlayerStorage();
  await storage.hydrate();

  const store = createPlayerStore<AudioPlayer>({
    mediaAdapter: createExpoAudioMediaAdapter(),
    storage,
    getSourceUrl: getStreamUrl,
    onPlaybackStarted: notifyAudioPlaybackStarted,
  });

  playerStore = store;

  void setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: "doNotMix",
  }).catch((error) => {
    console.error("Failed to configure the audio session:", error);
  });

  AppState.addEventListener("change", (state) => {
    if (state !== "active") {
      store.getState().flushPersistence();
    }
  });

  return store;
};

interface UsePlayer {
  (): MobilePlayerState;
  <T>(selector: (state: MobilePlayerState) => T): T;
  getState: () => MobilePlayerState;
}

const identitySelector = (state: MobilePlayerState) => state;

export const usePlayer = Object.assign(
  (selector: (state: MobilePlayerState) => unknown = identitySelector) =>
    useStore(getPlayerStore(), selector),
  {
    getState: () => getPlayerStore().getState(),
  },
) as unknown as UsePlayer;
