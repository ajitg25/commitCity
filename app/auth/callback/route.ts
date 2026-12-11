import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_RETURN_COOKIE, safeNextPath as safeNext } from "@/lib/chat/rules";
import { createSupabaseAuthClient } from "@/lib/supabase/auth";

/** GitHub sends the visitor here after login; trade the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const rawNext = request.cookies.get(LOGIN_RETURN_COOKIE)?.value;
  const next = safeNext(rawNext ? decodeURIComponent(rawNext) : null);
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseAuthClient();
    const { error } = supabase
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: new Error("Supabase is not configured") };
    if (!error) {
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
