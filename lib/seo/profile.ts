import type { DeveloperProfile } from "@/types/developer";

/**
 * Canonical permanent URL for a developer's 2026 GitHub Wrapped profile.
 */
export function getDeveloperYearPath(username: string): string {
  const cleaned = username.trim().replace(/^@/, "");
  return `/developer/${encodeURIComponent(cleaned)}/2026`;
}

/**
 * Only index real GitHub profiles (non-mock) that have public 2026 commit data.
 * Synthetic residents, 0-commit/private-only accounts, and unresolved lookups
 * stay navigable for users but are excluded from search indexes and sitemaps.
 */
export function isIndexableDeveloperProfile(
  developer: DeveloperProfile | null | undefined
): boolean {
  if (!developer) return false;
  if (!developer.username || developer.username.trim().length === 0) return false;
  if (developer.dataQuality === "mock") return false;
  return developer.publicCommits > 0;
}
