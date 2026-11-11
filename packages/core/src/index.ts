export type {
  MixGenre,
  MixMediaType,
  MixMetadataStatus,
  MixRecord,
  MixTrackRecord,
  TracklistEntry,
  TracklistsBySlug,
} from "./types/mix";

export { getDisplayTrackInfo } from "./domain/mix-display";

export {
  getMixRecencyTimestamp,
  sortMixesByDate,
  sortMixesByDisplayTitle,
  sortMixesByGenre,
  sortMixesByRecency,
  sortMixesForArchive,
  sortMixesForSimilarRecommendation,
  type MixArchiveSortKey,
} from "./domain/mix-sort";

export {
  getMixDetailBasePath,
  getMixHref,
  getMixListHref,
  getMixMediaType,
} from "./domain/mix-routes";

export { deriveSeed, shuffleWithSeed } from "./domain/mix-random";

export {
  getHomeMixSections,
  type HomeMixSection,
  type HomeSectionId,
  type HomeSectionLayout,
} from "./domain/home-sections";

export {
  createMixSearchIndex,
  getSearchableText,
  normalizeSearchText,
  searchMixes,
  type MixSearchIndex,
  type SearchableMix,
} from "./domain/search";
