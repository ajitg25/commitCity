import { describe, expect, it } from "vitest";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

describe("Flight & Tour Path Verification", () => {
  it("computes distinct target coordinates for Fly-To across city districts", () => {
    const world = generateCityWorld({ cityId: "bengaluru", developers: getMockDevelopersForCity("bengaluru", 140) });
    const sorted = [...world.towers].sort(
      (a, b) => b.developer.publicCommits - a.developer.publicCommits
    );

    const top = sorted[0];
    const mid = sorted[Math.floor(sorted.length / 2)];
    const dist = Math.hypot(top.worldX - mid.worldX, top.worldZ - mid.worldZ);

    expect(top.worldX).not.toBeNaN();
    expect(top.worldZ).not.toBeNaN();
    expect(dist).toBeGreaterThan(10);
  });
});
