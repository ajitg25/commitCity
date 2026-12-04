import { describe, expect, it } from "vitest";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/lib/data/mockDevelopers";

describe("Procedural City Engine", () => {
  it("generates at least 100 plots, 100+ developer towers, roads, parks, and all 4 districts", () => {
    const world = generateCityWorld({ cityId: "bengaluru" });

    expect(world.stats.totalPlots).toBeGreaterThanOrEqual(100);
    expect(world.stats.towerCount).toBeGreaterThanOrEqual(100);
    expect(world.roads.length).toBeGreaterThan(20);
    expect(world.stats.parkCount).toBeGreaterThanOrEqual(1);
    expect(world.trees.length).toBeGreaterThan(15);

    const districtTypes = new Set(world.districts.map((d) => d.type));
    expect(districtTypes).toEqual(
      new Set(["downtown", "innovation", "residential", "skyline"])
    );
  });

  it("is 100% deterministic across repeated generation calls", () => {
    const first = generateCityWorld({ cityId: "san-francisco" });
    const second = generateCityWorld({ cityId: "san-francisco" });

    expect(first.stats).toEqual(second.stats);
    expect(first.towers.map((t) => [t.plotCode, t.virtualHeight, t.worldX, t.worldZ])).toEqual(
      second.towers.map((t) => [t.plotCode, t.virtualHeight, t.worldX, t.worldZ])
    );
  });

  it("keeps developer plot positions persistent when commit counts change", () => {
    const baseDevs = getMockDevelopersForCity("tokyo", 124);
    const updatedDevs = baseDevs.map((d, idx) =>
      idx === 0 ? { ...d, publicCommits: d.publicCommits + 4200 } : d
    );

    const before = generateCityWorld({ cityId: "tokyo", developers: baseDevs });
    const after = generateCityWorld({ cityId: "tokyo", developers: updatedDevs });

    const devUsername = baseDevs[0].username;
    const towerBefore = before.towers.find((t) => t.developer.username === devUsername)!;
    const towerAfter = after.towers.find((t) => t.developer.username === devUsername)!;

    expect(towerAfter.plotCode).toBe(towerBefore.plotCode);
    expect(towerAfter.worldX).toBe(towerBefore.worldX);
    expect(towerAfter.worldZ).toBe(towerBefore.worldZ);
    expect(towerAfter.virtualHeight).toBeGreaterThan(towerBefore.virtualHeight);
  });

  it("produces visibly varied tower heights across the city", () => {
    const world = generateCityWorld({ cityId: "london" });
    const heights = world.towers.map((t) => t.virtualHeight);
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);

    expect(maxH - minH).toBeGreaterThan(25);
  });
});
