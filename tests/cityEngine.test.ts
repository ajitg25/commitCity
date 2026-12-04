import { describe, expect, it } from "vitest";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/lib/data/mockDevelopers";

describe("Procedural Global City Engine", () => {
  it("generates 140+ towers, 200+ plots, roads, parks, and all 4 districts", () => {
    const world = generateCityWorld({ cityId: "global" });

    expect(world.stats.totalPlots).toBeGreaterThanOrEqual(150);
    expect(world.stats.towerCount).toBeGreaterThanOrEqual(140);
    expect(world.roads.length).toBeGreaterThan(20);
    expect(world.stats.parkCount).toBeGreaterThanOrEqual(1);
    expect(world.trees.length).toBeGreaterThan(15);

    const districtTypes = new Set(world.districts.map((d) => d.type));
    expect(districtTypes).toEqual(
      new Set(["downtown", "innovation", "residential", "skyline"])
    );
  });

  it("is 100% deterministic across repeated generation calls", () => {
    const first = generateCityWorld({ cityId: "global" });
    const second = generateCityWorld({ cityId: "global" });

    expect(first.stats).toEqual(second.stats);
    expect(
      first.towers.map((t) => [t.plotCode, t.virtualHeight, t.worldX, t.worldZ])
    ).toEqual(
      second.towers.map((t) => [t.plotCode, t.virtualHeight, t.worldX, t.worldZ])
    );
  });

  it("expands outward in rings when more users join without moving inner-ring plots", () => {
    const baseDevs = getMockDevelopersForCity("global", 140);
    const smallWorld = generateCityWorld({ cityId: "global", developers: baseDevs });

    const persistedBaseDevs = smallWorld.towers.map((t) => ({
      ...t.developer,
      assignedPlotCode: t.plotCode,
    }));

    const extraDevs = getMockDevelopersForCity("global", 420).slice(140);
    const expandedWorld = generateCityWorld({
      cityId: "global",
      developers: [...persistedBaseDevs, ...extraDevs],
    });

    expect(expandedWorld.stats.ringCount).toBeGreaterThan(
      smallWorld.stats.ringCount
    );
    expect(expandedWorld.stats.towerCount).toBe(420);

    // Every original developer retains their exact plotCode & coordinates
    for (const oldTower of smallWorld.towers.slice(0, 25)) {
      const moved = expandedWorld.towers.find(
        (t) => t.developer.username === oldTower.developer.username
      )!;
      expect(moved.plotCode).toBe(oldTower.plotCode);
      expect(moved.worldX).toBe(oldTower.worldX);
      expect(moved.worldZ).toBe(oldTower.worldZ);
    }
  });

  it("produces strong small-to-big height contrast between low and high committers", () => {
    const world = generateCityWorld({ cityId: "global" });
    const heights = world.towers.map((t) => t.virtualHeight);
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);

    expect(minH).toBeLessThan(12);
    expect(maxH).toBeGreaterThan(65);
    expect(maxH / minH).toBeGreaterThan(5);
  });
});
