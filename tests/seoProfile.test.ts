import { describe, expect, it } from "vitest";
import { computeCityAggregateStats } from "@/lib/seo/cityStats";
import {
  getDeveloperYearPath,
  isIndexableDeveloperProfile,
} from "@/lib/seo/profile";
import type { DeveloperProfile } from "@/types/developer";

function makeProfile(overrides: Partial<DeveloperProfile>): DeveloperProfile {
  return {
    id: "gh-1",
    githubUserId: 1,
    username: "octocat",
    displayName: "The Octocat",
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    profileUrl: "https://github.com/octocat",
    bio: "Open source builder",
    location: "Gitropolis Global",
    cityId: "global",
    cityName: "Gitropolis Global",
    country: "Global",
    year: 2026,
    publicCommits: 150,
    dataQuality: "verified",
    primaryLanguage: "TypeScript",
    topRepo: "octocat/Spoon-Knife",
    streakDays: 12,
    lastSyncedAt: "2026-12-05T00:00:00.000Z",
    ...overrides,
  };
}

describe("SEO Profile Helpers & City Stats", () => {
  it("builds canonical /developer/USERNAME/2026 paths and filters indexability", () => {
    expect(getDeveloperYearPath("@ajitg25")).toBe("/developer/ajitg25/2026");

    expect(
      isIndexableDeveloperProfile(makeProfile({ dataQuality: "verified", publicCommits: 10 }))
    ).toBe(true);
    expect(
      isIndexableDeveloperProfile(makeProfile({ dataQuality: "estimated", publicCommits: 5 }))
    ).toBe(true);

    // Exclude synthetic starter residents, 0-commit/private-only profiles, and missing profiles
    expect(
      isIndexableDeveloperProfile(makeProfile({ dataQuality: "mock", publicCommits: 500 }))
    ).toBe(false);
    expect(
      isIndexableDeveloperProfile(makeProfile({ dataQuality: "verified", publicCommits: 0 }))
    ).toBe(false);
    expect(isIndexableDeveloperProfile(null)).toBe(false);
  });

  it("computes strictly database-backed aggregate city stats", () => {
    const devs = [
      makeProfile({ id: "1", username: "alice", publicCommits: 300, primaryLanguage: "Rust", dataQuality: "verified" }),
      makeProfile({ id: "2", username: "bob", publicCommits: 50, primaryLanguage: "TypeScript", dataQuality: "estimated" }),
      makeProfile({ id: "3", username: "demo-1", publicCommits: 1000, primaryLanguage: "Rust", dataQuality: "mock" }),
    ];

    const stats = computeCityAggregateStats(devs);
    expect(stats.totalDevelopers).toBe(3);
    expect(stats.verifiedDevelopers).toBe(1);
    expect(stats.estimatedDevelopers).toBe(1);
    expect(stats.starterResidents).toBe(1);
    expect(stats.totalTowers).toBe(3);
    expect(stats.totalPublicCommits).toBe(1350);
    expect(stats.verifiedPublicCommits).toBe(350);
    expect(stats.topLanguages[0]).toEqual({
      language: "Rust",
      count: 2,
      sharePct: 66.7,
    });
    expect(stats.topTowers[0].developer.username).toBe("demo-1");
  });
});
