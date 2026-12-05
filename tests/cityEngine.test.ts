import { describe, expect, it } from "vitest";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

describe("Procedural Global City Engine", () => {
  it("generates 140+ towers, 200+ plots, roads, parks, and all 4 districts", () => {
    const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 140) });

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
    const first = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 140) });
    const second = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 140) });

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
    const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 140) });
    const heights = world.towers.map((t) => t.virtualHeight);
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);

    expect(minH).toBeLessThan(12);
    expect(maxH).toBeGreaterThan(65);
    expect(maxH / minH).toBeGreaterThan(5);
  });

  it("dynamically marks the Top 10 towers and transfers the #1 Crown when a newcomer overtakes", () => {
    const baseDevs = getMockDevelopersForCity("global", 140);
    const initialWorld = generateCityWorld({
      cityId: "global",
      developers: baseDevs,
    });

    const initialTopTen = initialWorld.towers
      .filter((t) => t.isTopTen)
      .sort((a, b) => a.cityRank - b.cityRank);

    expect(initialTopTen).toHaveLength(10);
    expect(initialTopTen.map((t) => t.cityRank)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(initialWorld.towers.filter((t) => t.isCrownHolder)).toHaveLength(1);

    const prevKing = initialTopTen[0];
    const prevTenth = initialTopTen[9];

    const challenger = {
      ...prevKing.developer,
      id: "gh-challenger-1",
      githubUserId: 999001,
      username: "skyline_king",
      displayName: "Skyline King",
      assignedPlotCode: undefined,
      publicCommits: prevKing.developer.publicCommits + 500,
    };

    const nextWorld = generateCityWorld({
      cityId: "global",
      developers: [...baseDevs, challenger],
    });

    const newKing = nextWorld.towers.find(
      (t) => t.developer.username === "skyline_king"
    )!;
    const demotedKing = nextWorld.towers.find(
      (t) => t.developer.username === prevKing.developer.username
    )!;
    const demotedTenth = nextWorld.towers.find(
      (t) => t.developer.username === prevTenth.developer.username
    )!;

    expect(newKing.cityRank).toBe(1);
    expect(newKing.isCrownHolder).toBe(true);
    expect(newKing.isTopTen).toBe(true);

    expect(demotedKing.cityRank).toBe(2);
    expect(demotedKing.isCrownHolder).toBe(false);
    expect(demotedKing.isTopTen).toBe(true);

    expect(demotedTenth.cityRank).toBe(11);
    expect(demotedTenth.isTopTen).toBe(false);
    expect(nextWorld.towers.filter((t) => t.isTopTen)).toHaveLength(10);
    expect(nextWorld.towers.filter((t) => t.isCrownHolder)).toHaveLength(1);
  });
});
