import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/supabase";

let supabase: SupabaseClient<Database> | undefined;

const SUPABASE_REQUEST_TIMEOUT_MS = 10_000;

export const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    SUPABASE_REQUEST_TIMEOUT_MS,
  );
  const requestSignal = init?.signal;
  const abortFromRequest = () => controller.abort(requestSignal?.reason);

  if (requestSignal) {
    if (requestSignal.aborted) {
      abortFromRequest();
    } else {
      requestSignal.addEventListener("abort", abortFromRequest, {
        once: true,
      });
    }
  }

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
    requestSignal?.removeEventListener("abort", abortFromRequest);
  }
};

const getRequiredEnv = (key: string) => {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`${key} is not set`);
  }

  return value;
};

export const getSupabase = (): SupabaseClient<Database> => {
  if (supabase) {
    return supabase;
  }

  supabase = createClient<Database>(
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      global: {
        fetch: fetchWithTimeout,
      },
    },
  );

  return supabase;
};
