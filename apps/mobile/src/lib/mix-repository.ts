import { createMixRepository, type MixRepositoryClient } from "@mix/core";

import { getSupabase } from "./supabase";

let repository: ReturnType<typeof createMixRepository> | undefined;

export const getMixRepository = () => {
  if (!repository) {
    // The narrow core contract and supabase-js' generic builders meet at this boundary.
    repository = createMixRepository(
      getSupabase() as unknown as MixRepositoryClient,
    );
  }

  return repository;
};
