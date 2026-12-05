import { notFound, permanentRedirect } from "next/navigation";
import { getDeveloperYearPath } from "@/lib/seo/profile";

export const dynamic = "force-dynamic";

interface DeveloperLegacyPageProps {
  params: Promise<{ username: string }>;
}

/**
 * Permanently redirects legacy `/developer/[username]` URLs to the canonical
 * `/developer/[username]/2026` route (HTTP 308) to prevent duplicate content.
 */
export default async function DeveloperLegacyRedirectPage({
  params,
}: DeveloperLegacyPageProps) {
  const { username } = await params;
  const cleaned = decodeURIComponent(username).trim().replace(/^@/, "");
  if (!cleaned) {
    notFound();
  }
  permanentRedirect(getDeveloperYearPath(cleaned));
}
