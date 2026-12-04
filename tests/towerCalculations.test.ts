import { describe, expect, it } from "vitest";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import {
  calculateSceneTowerHeight,
  calculateVirtualTowerHeight,
} from "@/lib/calculations/towerHeight";

describe("Tower height & tier calculations", () => {
  it("computes the logarithmic virtual height formula H = 20 + 12 * log10(commits + 1)", () => {
    expect(calculateVirtualTowerHeight(0)).toBe(20);
    expect(calculateVirtualTowerHeight(9)).toBe(32);
    expect(calculateVirtualTowerHeight(99)).toBe(44);
    expect(calculateVirtualTowerHeight(999)).toBe(56);
    expect(calculateVirtualTowerHeight(5000)).toBeGreaterThan(64);
  });

  it("clamps negative commit counts safely to zero", () => {
    expect(calculateVirtualTowerHeight(-42)).toBe(20);
    expect(calculateSceneTowerHeight(-10)).toBe(calculateSceneTowerHeight(0));
  });

  it("maps commits cleanly into the 5 architectural tiers", () => {
    expect(getBuildingTier(0).tier).toBe(1);
    expect(getBuildingTier(75).tier).toBe(2);
    expect(getBuildingTier(300).tier).toBe(3);
    expect(getBuildingTier(1000).tier).toBe(4);
    expect(getBuildingTier(2500).tier).toBe(5);
  });
});
