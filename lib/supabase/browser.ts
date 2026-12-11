"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/public";

let client: SupabaseClient | null | undefined;

/** One shared browser client (GitHub login session + realtime). Null when Supabase is not configured. */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const config = getSupabasePublicConfig();
  client = config ? createBrowserClient(config.url, config.key) : null;
  return client;
}
