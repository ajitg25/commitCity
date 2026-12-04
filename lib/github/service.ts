import { getCityConfig } from "@/constants/cities";
import { MemoryTTLCache } from "@/lib/cache/memoryCache";
import type { DeveloperProfile } from "@/types/developer";
import { fetchGitHubJson, type GitHubPublicUser } from "./client";
import { collectPublicCommitsForYear } from "./contributions";

const profileCache = new MemoryTTLCache<DeveloperProfile>(1000 * 60 * 15);

export interface GitHubLookupResult {
  developer: DeveloperProfile | null;
  error?: string;
}

export async function lookupPublicGitHubDeveloper(
  rawUsername: string,
  cityId = "bengaluru"
): Promise<GitHubLookupResult> {
  const username = rawUsername.trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return { developer: null, error: "Invalid GitHub username format." };
  }

  const city = getCityConfig(cityId);
  const cacheKey = `${username.toLowerCase()}:${city.id}`;
  const cached = profileCache.get(cacheKey);
  if (cached) {
    return { developer: cached };
  }

  const userRes = await fetchGitHubJson<GitHubPublicUser>(
    `https://api.github.com/users/${encodeURIComponent(username)}`
  );

  if (!userRes.data) {
    return {
      developer: null,
      error:
        userRes.status === 404
          ? `GitHub user "@${username}" was not found.`
          : userRes.error ?? "Unable to reach GitHub API.",
    };
  }

  const user = userRes.data;
  const summary = await collectPublicCommitsForYear(user);

  const developer: DeveloperProfile = {
    id: `gh-${user.id}`,
    githubUserId: user.id,
    username: user.login,
    displayName: user.name?.trim() || user.login,
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    bio: user.bio?.trim() || summary.note,
    cityId: city.id,
    cityName: city.name,
    country: city.country,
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
