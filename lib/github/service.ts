import { getCityConfig } from "@/constants/cities";
import { MemoryTTLCache } from "@/lib/cache/memoryCache";
import type { DeveloperProfile } from "@/types/developer";
import { fetchGitHubJson, type GitHubPublicUser } from "./client";
import { collectPublicCommitsForYear } from "./contributions";

const profileCache = new MemoryTTLCache<DeveloperProfile>(1000 * 60 * 15);

export interface GitHubLookupResult {
  developer: DeveloperProfile | null;
  error?: string;
  /** True only when GitHub confirms the account does not exist (or the name is invalid). */
  notFound?: boolean;
}

export async function lookupPublicGitHubDeveloper(
  rawUsername: string,
  _cityId = "global"
): Promise<GitHubLookupResult> {
  const username = rawUsername.trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return { developer: null, error: "Invalid GitHub username format.", notFound: true };
  }

  const city = getCityConfig("global");
  const cacheKey = `${username.toLowerCase()}:global`;
  const cached = profileCache.get(cacheKey);
  if (cached) {
    return { developer: cached };
  }

  const userRes = await fetchGitHubJson<GitHubPublicUser>(
    `https://api.github.com/users/${encodeURIComponent(username)}`
  );

  if (!userRes.data) {
    if (userRes.status === 404) {
      return { developer: null, error: `GitHub user "@${username}" was not found.`, notFound: true };
    }
    console.error(
      `[Gitropolis][GitHub] User lookup failed for @${username} (status ${userRes.status}): ${userRes.error}`
    );
    return {
      developer: null,
      error: "GitHub is temporarily unavailable. Please try again shortly.",
    };
  }

  const user = userRes.data;
  const summary = await collectPublicCommitsForYear(user);
  const userLocation = user.location?.trim() || "Earth";

  const developer: DeveloperProfile = {
    id: `gh-${user.id}`,
    githubUserId: user.id,
    username: user.login,
    displayName: user.name?.trim() || user.login,
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    bio: user.bio?.trim() || summary.note,
    location: userLocation,
    cityId: city.id,
    cityName: userLocation,
    country: userLocation.split(",").pop()?.trim() || "Earth",
    year: 2026,
    publicCommits: summary.publicCommits,
    dataQuality: summary.dataQuality,
    dataNote: summary.note,
    primaryLanguage: summary.primaryLanguage,
    topRepo: summary.topRepo,
    streakDays: summary.streakDays,
    calendar: summary.calendar,
    lastSyncedAt: new Date().toISOString(),
  };

  profileCache.set(cacheKey, developer);
  return { developer };
}
