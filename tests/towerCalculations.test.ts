import { describe, expect, it } from "vitest";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import {
  calculateSceneTowerHeight,
  calculateVirtualTowerHeight,
} from "@/lib/calculations/towerHeight";

describe("Tower height & tier calculations", () => {
  it("computes the softened power-log virtual height formula keeping low commits cottage-sized", () => {
    expect(calculateVirtualTowerHeight(0)).toBe(5);
    expect(calculateVirtualTowerHeight(5)).toBeLessThan(12);
    expect(calculateVirtualTowerHeight(10)).toBeLessThan(15);
    expect(calculateVirtualTowerHeight(99)).toBeCloseTo(27.6, 0);
    expect(calculateVirtualTowerHeight(999)).toBeCloseTo(49.1, 0);
    expect(calculateVirtualTowerHeight(5000)).toBeGreaterThan(65);
  });

  it("clamps negative commit counts safely to zero", () => {
    expect(calculateVirtualTowerHeight(-42)).toBe(5);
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
