import { describe, expect, it } from "vitest";
import { CommitCityRepository } from "@/lib/db/repository";
import type { DeveloperProfile } from "@/types/developer";

describe("SQLite Persistent Repository", () => {
  it("seeds global residents, persists new GitHub developers, and locks their assigned plot on update", async () => {
    const repo = new CommitCityRepository(":memory:");
    const initial = await repo.listAllDevelopers();
    expect(initial.length).toBe(140);

    const newDev: DeveloperProfile = {
      id: "gh-83587080",
      githubUserId: 83587080,
      username: "ajitg25",
      displayName: "Ajit J Gupta",
      avatarUrl: "https://avatars.githubusercontent.com/u/83587080?v=4",
      profileUrl: "https://github.com/ajitg25",
      bio: "Enthusiast Problem Solver",
      location: "Bengaluru, India",
      cityId: "global",
      cityName: "Bengaluru, India",
      country: "India",
      year: 2026,
      publicCommits: 102,
      dataQuality: "verified",
      dataNote: "Verified 2026 public commit contributions via GitHub GraphQL.",
      primaryLanguage: "Python",
      topRepo: "ajitg25/portfolioV2",
      streakDays: 14,
      lastSyncedAt: "2026-12-05T00:00:00.000Z",
    };

    const firstSave = await repo.upsertDeveloperAndAssignTower(newDev);
    expect(firstSave.developer.assignedPlotCode).toBeTruthy();
    expect(firstSave.tower.virtualHeight).toBeCloseTo(27.8, 1);

    const fetched = await repo.getDeveloperByUsername("ajitg25");
    expect(fetched?.assignedPlotCode).toBe(firstSave.developer.assignedPlotCode);
    expect(fetched?.publicCommits).toBe(102);

    // Updating commits preserves exact same plotCode while growing tower height
    const secondSave = await repo.upsertDeveloperAndAssignTower({
      ...newDev,
      publicCommits: 850,
    });
    expect(secondSave.developer.assignedPlotCode).toBe(
      firstSave.developer.assignedPlotCode
    );
    expect(secondSave.tower.virtualHeight).toBeGreaterThan(
      firstSave.tower.virtualHeight
    );
  });
});
