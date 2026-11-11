import { createPlayerStore, type PlayerState, type PlayerTrack } from "@mix/core";
import { useStore } from "zustand";

import { browserStorage } from "@/lib/browser-storage";
import { createHtmlAudioMediaAdapter } from "@/lib/html-audio-media-adapter";
import { AUDIO_PLAYBACK_STARTED_EVENT } from "@/lib/playback-coordination";

export type { PlayerTrack };

export type WebPlayerState = PlayerState<HTMLAudioElement>;

const playerStore = createPlayerStore<HTMLAudioElement>({
  mediaAdapter: createHtmlAudioMediaAdapter(),
  storage: browserStorage,
  onPlaybackStarted: () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(AUDIO_PLAYBACK_STARTED_EVENT));
    }
  },
});

if (typeof window !== "undefined") {
  const persistOnHide = () => playerStore.getState().flushPersistence();
  const persistOnVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      playerStore.getState().flushPersistence();
    }
  };

  window.addEventListener("pagehide", persistOnHide);
  window.addEventListener("beforeunload", persistOnHide);
  document.addEventListener("visibilitychange", persistOnVisibilityChange);
}

interface UsePlayer {
  (): WebPlayerState;
  <T>(selector: (state: WebPlayerState) => T): T;
  getState: typeof playerStore.getState;
  setState: typeof playerStore.setState;
  subscribe: typeof playerStore.subscribe;
}

const identitySelector = (state: WebPlayerState) => state;

export const usePlayer = Object.assign(
  (selector: (state: WebPlayerState) => unknown = identitySelector) =>
    useStore(playerStore, selector),
  {
    getState: playerStore.getState,
    setState: playerStore.setState,
    subscribe: playerStore.subscribe,
  },
) as unknown as UsePlayer;
