import { describe, expect, it } from "vitest";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import {
  calculateSceneTowerHeight,
  calculateVirtualTowerHeight,
} from "@/lib/calculations/towerHeight";

describe("Tower height & tier calculations", () => {
  it("computes the small-to-big logarithmic virtual height formula H = 6 + 18 * log10(commits + 1)", () => {
    expect(calculateVirtualTowerHeight(0)).toBe(6);
    expect(calculateVirtualTowerHeight(9)).toBe(24);
    expect(calculateVirtualTowerHeight(99)).toBe(42);
    expect(calculateVirtualTowerHeight(999)).toBe(60);
    expect(calculateVirtualTowerHeight(5000)).toBeGreaterThan(72);
  });

  it("clamps negative commit counts safely to zero", () => {
    expect(calculateVirtualTowerHeight(-42)).toBe(6);
    expect(calculateSceneTowerHeight(-10)).toBe(calculateSceneTowerHeight(0));
  });

  it("maps commits cleanly into the 5 architectural tiers", () => {
    expect(getBuildingTier(0).tier).toBe(1);
    expect(getBuildingTier(40).tier).toBe(2);
    expect(getBuildingTier(200).tier).toBe(3);
    expect(getBuildingTier(800).tier).toBe(4);
    expect(getBuildingTier(2000).tier).toBe(5);
  });
});
