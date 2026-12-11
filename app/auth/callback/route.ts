import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath as safeNext } from "@/lib/chat/rules";
import { createSupabaseAuthClient } from "@/lib/supabase/auth";

/** GitHub sends the visitor here after login; trade the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseAuthClient();
    const { error } = supabase
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: new Error("Supabase is not configured") };
    if (!error) {
      return NextResponse.redirect(new URL(next, url.origin));
    }
    console.error("[Gitropolis][auth] GitHub login failed:", error.message);
  }

  const back = new URL(next, url.origin);
  back.searchParams.set("login", "failed");
  return NextResponse.redirect(back);
}
