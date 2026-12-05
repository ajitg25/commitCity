/**
 * Server-only Supabase configuration helper.
 * Supports both legacy `SUPABASE_SERVICE_ROLE_KEY` and Supabase's newer
 * `SUPABASE_SECRET_KEY` naming. Never expose these keys to the browser.
 */
export interface SupabaseServerConfig {
  url: string;
  secretKey: string;
}

export function getSupabaseServerConfig(): SupabaseServerConfig | null {
  const url = (
    process.env.GITROPOLIS_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL
  )?.trim();
  const secretKey = (
    process.env.GITROPOLIS_SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();

  if (!url || !secretKey) {
    return null;
  }
  return { url, secretKey };
}
