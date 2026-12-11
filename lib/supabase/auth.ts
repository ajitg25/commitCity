import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "@/lib/supabase/public";
import { getSupabaseServerConfig } from "@/lib/supabase/server";

/** Supabase client bound to the visitor's auth cookies (route handlers only). */
export async function createSupabaseAuthClient(): Promise<SupabaseClient | null> {
  const config = getSupabasePublicConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        for (const { name, value, options } of toSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}

/** The signed-in user, verified with Supabase Auth (not just read from the cookie). */
export async function getSignedInUser(): Promise<User | null> {
  const supabase = await createSupabaseAuthClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}

/** GitHub's numeric user id for a Supabase user who signed in with GitHub. */
export function getGitHubIdentityId(user: User): number | null {
  const identity = user.identities?.find((i) => i.provider === "github");
  const raw = identity?.id ?? identity?.identity_data?.provider_id ?? user.user_metadata?.provider_id;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

let adminClient: SupabaseClient | null | undefined;

/** Server-only client with the secret key. Bypasses row level security. */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (adminClient !== undefined) return adminClient;
  const config = getSupabaseServerConfig();
  adminClient = config
    ? createClient(config.url, config.secretKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
  return adminClient;
}
