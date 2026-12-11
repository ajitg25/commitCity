import { after, NextResponse, type NextRequest } from "next/server";
import { LOGIN_RETURN_COOKIE, safeNextPath as safeNext } from "@/lib/chat/rules";
import { ensureDeveloperTower } from "@/lib/github/ensureTower";
import { createSupabaseAuthClient } from "@/lib/supabase/auth";

/** How long login waits for a new visitor's tower before finishing it in the background. */
const TOWER_WAIT_MS = 6000;

/**
 * First-time visitors who sign in with GitHub get a tower, just like searching their
 * username would. Wait briefly so it's usually there when they land; otherwise let it
 * finish after the redirect.
 */
async function buildTowerOnSignIn(login: string | undefined) {
  if (!login) return;
  const job = ensureDeveloperTower(login).catch((err) => {
    console.error(`[Gitropolis][auth] Tower build failed for @${login}:`, err);
    return false;
  });
  const finished = await Promise.race([
    job.then(() => true),
    new Promise<false>((resolve) => setTimeout(() => resolve(false), TOWER_WAIT_MS)),
  ]);
  if (!finished) after(() => job);
}

/** GitHub sends the visitor here after login; trade the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const rawNext = request.cookies.get(LOGIN_RETURN_COOKIE)?.value;
  const next = safeNext(rawNext ? decodeURIComponent(rawNext) : null);
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseAuthClient();
    const { data, error } = supabase
      ? await supabase.auth.exchangeCodeForSession(code)
      : { data: null, error: new Error("Supabase is not configured") };
    if (!error) {
      const login = data?.user?.user_metadata?.user_name;
      await buildTowerOnSignIn(typeof login === "string" ? login : undefined);
      const res = NextResponse.redirect(new URL(next, url.origin));
      res.cookies.delete(LOGIN_RETURN_COOKIE);
      return res;
    }
    console.error("[Gitropolis][auth] GitHub login failed:", error.message);
  }

  const back = new URL(next, url.origin);
  back.searchParams.set("login", "failed");
  const res = NextResponse.redirect(back);
  res.cookies.delete(LOGIN_RETURN_COOKIE);
  return res;
}
