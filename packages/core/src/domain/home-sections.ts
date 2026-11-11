import { DJ_MR_JAY_PICK_SLUGS } from "../data/dj-mr-jay-picks";
import type { MixRecord } from "../types/mix";

import { getDisplayTrackInfo } from "./mix-display";
import { deriveSeed, shuffleWithSeed } from "./mix-random";
import { getMixListHref } from "./mix-routes";

export type HomeSectionLayout = "grid" | "carousel";

export type HomeSectionId =
  | "latest-additions"
  | "video-mixes"
  | "dj-mr-jay-picks"
  | "soul-classics"
  | "kenya-club-bangers-by-year"
  | "hip-hop-and-rnb"
  | "tributes";

export type HomeMixSection = {
  id: HomeSectionId;
  title: string;
  mixes: MixRecord[];
  mobileLayout?: HomeSectionLayout;
  showAllHref?: string;
};

const LATEST_SECTION_LIMIT = 5;
const HIP_HOP_AND_RNB_SECTION_LIMIT = 10;
const SOUL_SECTION_LIMIT = 6;
const VIDEO_SECTION_LIMIT = 10;
const MIXUP_TITLE_PATTERN = /\bmixup\b/i;
const TIMELESS_PARTY_ANTHEMS_TITLE_PATTERN = /\btimeless party anthems\b/i;
const TITLE_YEAR_PATTERN = /\b(19|20)\d{2}\b/;
const HIP_HOP_AND_RNB_PATTERN = /hip[\s-]?hop|rap|r&b|rnb/;
const SOUL_PATTERN = /\bsoul\b/;
const TRIBUTE_TITLE_PATTERN = /\b(?:tributes?|memory)\b/i;
const TRIBUTE_ARTIST_PATTERN = /\b(?:jay[\s-]?z|2\s*pac|tupac)\b/i;
const VARIOUS_ARTIST_PATTERN = /\bvarious\b/i;

const getGenreText = (mix: MixRecord) =>
  (mix.genre ?? []).join(" ").toLowerCase();

const getMixTitleYear = (title: string) => {
  const match = title.match(TITLE_YEAR_PATTERN);
  return match ? Number(match[0]) : null;
};

const sortKenyaClubBangersByYear = (mixes: MixRecord[]) =>
  [...mixes].sort((leftMix, rightMix) => {
    const leftYear = getMixTitleYear(leftMix.title) ?? Number.NEGATIVE_INFINITY;
    const rightYear =
      getMixTitleYear(rightMix.title) ?? Number.NEGATIVE_INFINITY;

    if (rightYear !== leftYear) {
      return rightYear - leftYear;
    }

    return leftMix.title.localeCompare(rightMix.title, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

const takeAvailableMixes = (
  mixes: MixRecord[],
  usedMixIds: Set<string>,
  limit = Number.POSITIVE_INFINITY,
  deduplicate = true,
) => {
  const selectedMixes: MixRecord[] = [];

  for (const mix of mixes) {
    if (deduplicate && usedMixIds.has(mix.id)) {
      continue;
    }

    selectedMixes.push(mix);

    if (selectedMixes.length >= limit) {
      break;
    }
  }

  return selectedMixes;
};

const addSection = ({
  sections,
  usedMixIds,
  id,
  title,
  mixes,
  limit,
  deduplicate = true,
  mobileLayout = "grid",
  showAllHref,
}: {
  sections: HomeMixSection[];
  usedMixIds: Set<string>;
  id: HomeSectionId;
  title: string;
  mixes: MixRecord[];
  limit?: number;
  deduplicate?: boolean;
  mobileLayout?: HomeSectionLayout;
  showAllHref?: string;
}) => {
  const selectedMixes = takeAvailableMixes(
    mixes,
    usedMixIds,
    limit,
    deduplicate,
  );

  if (!selectedMixes.length) {
    return;
  }

  for (const mix of selectedMixes) {
    usedMixIds.add(mix.id);
  }

  sections.push({ id, title, mixes: selectedMixes, mobileLayout, showAllHref });
};

const getCuratedPickMixes = (mixes: MixRecord[]) => {
  const mixesBySlug = new Map<string, MixRecord>();

  for (const mix of mixes) {
    if (!mix.slug || mix.media_type === "video") {
      continue;
    }

    mixesBySlug.set(mix.slug, mix);
  }

  const curatedMixes: MixRecord[] = [];

  for (const slug of DJ_MR_JAY_PICK_SLUGS) {
    const mix = mixesBySlug.get(slug);

    if (mix) {
      curatedMixes.push(mix);
    }
  }

  return curatedMixes;
};

const isHipHopOrRnBMix = (mix: MixRecord) =>
  HIP_HOP_AND_RNB_PATTERN.test(getGenreText(mix));

const isKenyaClubBangerMix = (mix: MixRecord) =>
  MIXUP_TITLE_PATTERN.test(mix.title) ||
  TIMELESS_PARTY_ANTHEMS_TITLE_PATTERN.test(mix.title);

const hasTributeTitle = (mix: MixRecord) =>
  TRIBUTE_TITLE_PATTERN.test(mix.title);

const isNamedTributeArtistMix = (mix: MixRecord) => {
  const { artist, title } = getDisplayTrackInfo(mix);
  const searchable = [mix.title, title, artist].filter(Boolean).join(" ");

  return TRIBUTE_ARTIST_PATTERN.test(searchable);
};

const isTributeMix = (mix: MixRecord) => {
  if (hasTributeTitle(mix) || isNamedTributeArtistMix(mix)) {
    return true;
  }

  const artist = getDisplayTrackInfo(mix).artist;

  if (!artist) {
    return false;
  }

  return !VARIOUS_ARTIST_PATTERN.test(artist);
};

const excludeTributeMixes = (mixes: MixRecord[]) =>
  mixes.filter((mix) => !isTributeMix(mix));

const isLatestAdditionMix = (mix: MixRecord) => !isTributeMix(mix);

const isSoulMix = (mix: MixRecord) => SOUL_PATTERN.test(getGenreText(mix));

const isVideoMix = (mix: MixRecord) => mix.media_type === "video";

const isAudioMix = (mix: MixRecord) => !isVideoMix(mix);

const randomizeSectionMixes = (
  mixes: MixRecord[],
  randomSeed: number,
  sectionId: string,
) => shuffleWithSeed(mixes, deriveSeed(randomSeed, sectionId));

export const getHomeMixSections = (
  mixes: MixRecord[],
  randomSeed = 0,
): HomeMixSection[] => {
  const sections: HomeMixSection[] = [];
  const usedMixIds = new Set<string>();
  const audioMixes = mixes.filter(isAudioMix);
  const videoMixes = mixes.filter(isVideoMix);

  addSection({
    sections,
    usedMixIds,
    id: "latest-additions",
    title: "Latest additions",
    mixes: audioMixes.filter(isLatestAdditionMix),
    limit: LATEST_SECTION_LIMIT,
    showAllHref: getMixListHref("audio"),
  });

  addSection({
    sections,
    usedMixIds,
    id: "video-mixes",
    title: "Video mixes",
    mixes: randomizeSectionMixes(videoMixes, randomSeed, "video-mixes"),
    limit: VIDEO_SECTION_LIMIT,
    mobileLayout: "carousel",
    showAllHref: getMixListHref("video"),
  });

  addSection({
    sections,
    usedMixIds,
    id: "dj-mr-jay-picks",
    title: "Top DJ Mr. Jay picks",
    mixes: randomizeSectionMixes(
      excludeTributeMixes(getCuratedPickMixes(audioMixes)),
      randomSeed,
      "dj-mr-jay-picks",
    ),
    deduplicate: false,
    mobileLayout: "carousel",
  });

  addSection({
    sections,
    usedMixIds,
    id: "soul-classics",
    title: "Soul classics",
    mixes: randomizeSectionMixes(
      excludeTributeMixes(audioMixes.filter(isSoulMix)),
      randomSeed,
      "soul-classics",
    ),
    limit: SOUL_SECTION_LIMIT,
  });

  addSection({
    sections,
    usedMixIds,
    id: "kenya-club-bangers-by-year",
    title: "Kenya club bangers by year",
    mixes: sortKenyaClubBangersByYear(
      excludeTributeMixes(audioMixes.filter(isKenyaClubBangerMix)),
    ),
    mobileLayout: "carousel",
  });

  addSection({
    sections,
    usedMixIds,
    id: "hip-hop-and-rnb",
    title: "Hip Hop & R&B",
    mixes: randomizeSectionMixes(
      excludeTributeMixes(audioMixes.filter(isHipHopOrRnBMix)),
      randomSeed,
      "hip-hop-and-rnb",
    ),
    limit: HIP_HOP_AND_RNB_SECTION_LIMIT,
  });

  addSection({
    sections,
    usedMixIds,
    id: "tributes",
    title: "Tribute mixes",
    mixes: randomizeSectionMixes(
      audioMixes.filter(isTributeMix),
      randomSeed,
      "tributes",
    ),
    mobileLayout: "carousel",
  });

  return sections;
};
