import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, storageEnabled } from "../config/env";
import { ApiError } from "./errors";

/**
 * Server-only Supabase client, authenticated with the service-role key.
 *
 * This client exists purely for Storage. Database access goes through Prisma
 * so the schema has one source of truth; using the Supabase JS client for
 * tables as well would give us two competing data layers.
 */
let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (!storageEnabled) {
    throw new ApiError(
      503,
      "STORAGE_NOT_CONFIGURED",
      "Image storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
    );
  }

  if (!client) {
    client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return client;
}

export const storageBucket = env.SUPABASE_STORAGE_BUCKET;

export { storageEnabled };
