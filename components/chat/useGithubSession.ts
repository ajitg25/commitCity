"use client";

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { LOGIN_RETURN_COOKIE } from "@/lib/chat/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

/** GitHub login state for chat and guestbooks. GitHub is the only sign-in option. */
export function useGithubSession() {
  const supabase = getSupabaseBrowserClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  /** `returnTo` overrides the page to come back to after GitHub login. */
  const signIn = useCallback(
    async (returnTo?: string) => {
      if (!supabase) return;
      const here = new URL(window.location.href);
      here.searchParams.delete("login");
      const next = returnTo ?? `${here.pathname}${here.search}`;
      document.cookie = `${LOGIN_RETURN_COOKIE}=${encodeURIComponent(next)}; Path=/; Max-Age=600; SameSite=Lax`;
      await supabase.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, [supabase]);

  return { user, loading, available: Boolean(supabase), signIn, signOut };
}
