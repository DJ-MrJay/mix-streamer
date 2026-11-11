import {
  getDisplayTrackInfo,
  getMixMediaType,
  type MixRecord,
  type PlayerTrack,
} from "@mix/core";

export const getPlayerTrack = (mix: MixRecord): PlayerTrack => {
  const trackInfo = getDisplayTrackInfo(mix);

  return {
    id: mix.id,
    title: trackInfo.title,
    drive_file_id: mix.drive_file_id,
    slug: mix.slug,
    media_type: getMixMediaType(mix),
    cover_image_url: mix.cover_image_url ?? undefined,
    artist: trackInfo.artist,
    album: mix.album ?? null,
    genre: mix.genre ?? null,
    year: mix.year ?? null,
  };
};
