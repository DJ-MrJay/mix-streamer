import "server-only";

import {
  createMixRepository,
  type MixRepository,
  type MixRepositoryClient,
} from "@mix/core";

import { TRACKLISTS } from "@/data/tracklists";
import { getSupabase } from "@/lib/supabase";

let repository: MixRepository | undefined;

export const getMixRepository = (): MixRepository => {
  if (!repository) {
    // The narrow core contract and supabase-js' generic builders meet at this boundary.
    repository = createMixRepository(
      getSupabase() as unknown as MixRepositoryClient,
      { fallbackTracklists: TRACKLISTS },
    );
  }

  return repository;
};
