import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { buildingRects, createStringLights } from "@/game/rendering/StringLights";
import {
  MAX_SAG,
  MIN_SAG,
  POLE_TOP_HEIGHT,
  STREETLIGHT_BASE_Y,
  roadRect,
  sagAt,
  sagFor,
  segmentTouchesRect,
  sideOfRoad,
  stringBulbs,
  stringLightSpans,
} from "@/game/rendering/stringLightsLayout";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { RoadSegment, StreetlightData } from "@/types/city";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";


/** One long straight road along x with lights every 20 units on both sides. */
const road = (id: string, x: number, z: number, length = 100, width = 6): RoadSegment => ({
  id, x, z, width, length, orientation: "horizontal", isAvenue: false,
});
const light = (id: string, x: number, z: number, rotationY = 0): StreetlightData => ({ id, x, z, rotationY });

describe("segmentTouchesRect", () => {
  const r = { x: 0, z: 0, hx: 2, hz: 2 };
  it("detects crossings, misses and touching", () => {
    expect(segmentTouchesRect(-5, 0, 5, 0, r)).toBe(true);
    expect(segmentTouchesRect(-5, 3, 5, 3, r)).toBe(false);
    expect(segmentTouchesRect(-5, 3, 5, 3, r, 1.5)).toBe(true);
    expect(segmentTouchesRect(-5, -5, -1, -5, r)).toBe(false);
    expect(segmentTouchesRect(0, 0, 0.5, 0.5, r)).toBe(true); // fully inside
  });
});

describe("string light spans on a synthetic street", () => {
  const roads = [road("r", 0, 0)];
  const north = [-30, -10, 10, 30].map((x, i) => light(`n${i}`, x, -3.5, 0));
  const south = [-20, 20].map((x, i) => light(`s${i}`, x, 3.5, Math.PI));

  it("joins neighbours on the same side only", () => {
    const spans = stringLightSpans([...north, ...south], roads, []);
    const pairs = spans.map((s) => `${s.fromId}-${s.toId}`).sort();
    expect(pairs).toEqual(["n0-n1", "n1-n2", "n2-n3", "s0-s1"]);
    for (const s of spans) expect(Math.sign(s.a.z)).toBe(Math.sign(s.b.z)); // never across the road
  });

  it("does not string lights that are too far apart", () => {
    expect(stringLightSpans([light("a", -30, -3.5), light("b", 30, -3.5)], roads, [], 45)).toEqual([]);
  });

  it("does not cross a perpendicular road", () => {
    const cross: RoadSegment = { id: "c", x: 0, z: -3.5, width: 6, length: 40, orientation: "vertical", isAvenue: false };
    const spans = stringLightSpans([light("a", -10, -3.5), light("b", 10, -3.5)], [...roads, cross], []);
    expect(spans).toEqual([]);
  });

  it("does not go through a building", () => {
    const b = { x: 0, z: -3.5, hx: 2, hz: 2 };
    expect(stringLightSpans([light("a", -10, -3.5), light("b", 10, -3.5)], roads, [b])).toEqual([]);
    expect(stringLightSpans([light("a", -10, -3.5), light("b", 10, -3.5)], roads, [])).toHaveLength(1);
  });

  it("sorts lights that are given out of order", () => {
    const shuffled = [north[2], north[0], north[3], north[1]];
    expect(stringLightSpans(shuffled, roads, []).map((s) => s.fromId + s.toId).sort()).toEqual(["n0n1", "n1n2", "n2n3"]);
  });

  it("recognises which side of which road a light stands on", () => {
    expect(sideOfRoad(north[0], roads)!.key).not.toBe(sideOfRoad(south[0], roads)!.key);
    expect(sideOfRoad(north[0], roads)!.key).toBe(sideOfRoad(north[1], roads)!.key);
    expect(sideOfRoad(light("far", 0, -50), roads)).toBeNull();
  });
});

describe("string bulbs", () => {
  const roads = [road("r", 0, 0)];
  const spans = stringLightSpans([light("a", -20, -3.5), light("b", 20, -3.5)], roads, []);

  it("sag below the ends in the middle, are above the ground, and stay on the span", () => {
    const bulbs = stringBulbs(spans);
    const topY = STREETLIGHT_BASE_Y + POLE_TOP_HEIGHT;
    expect(bulbs.length).toBeGreaterThan(10);
    const lowest = Math.min(...bulbs.map((b) => b.y));
    expect(lowest).toBeLessThan(topY - MIN_SAG + 1e-9);
    expect(lowest).toBeGreaterThanOrEqual(topY - MAX_SAG - 1e-9);
    for (const b of bulbs) {
      expect(b.y).toBeLessThan(topY); // always hangs below the pole tops
      expect(b.y).toBeGreaterThan(2); // clear of people and vehicles
      expect(b.z).toBeCloseTo(-3.5, 9); // along the line, never sideways
      expect(b.x).toBeGreaterThan(-20);
      expect(b.x).toBeLessThan(20);
    }
    // Lowest in the middle
    const mid = bulbs.reduce((m, b) => (Math.abs(b.x) < Math.abs(m.x) ? b : m));
    expect(mid.y).toBeCloseTo(topY - sagFor(40), 1);
  });

  it("has a sag that is zero at the poles and grows to the middle", () => {
    expect(sagAt(30, 0)).toBe(0);
    expect(sagAt(30, 1)).toBe(0);
    expect(sagAt(30, 0.5)).toBeCloseTo(sagFor(30), 12);
    expect(sagAt(30, 0.25)).toBeLessThan(sagAt(30, 0.5));
  });
});

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });
const materials = () => new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) => (k === "festive" ? t.festive : (t[k] ??= new THREE.MeshStandardMaterial())),
  set: (t, k: string, v) => ((t[k] = v), true),
}) as unknown as CityMaterialSet;

describe("string lights in the generated city", () => {
  it("never crosses a road or a building, however far apart the lights are allowed to be", () => {
    const spans = stringLightSpans(world.streetlights, world.roads, buildingRects(world), Infinity);
    const rects = [...world.roads.map(roadRect), ...buildingRects(world)];
    for (const s of spans) {
      for (const r of rects) expect(segmentTouchesRect(s.a.x, s.a.z, s.b.x, s.b.z, r)).toBe(false);
    }
  });

  it("strings only the outer edge of the city today, where no cross road exists", () => {
    // Inside the grid, same-side neighbours are always separated by a cross road, so they are skipped.
    const spans = stringLightSpans(world.streetlights, world.roads, buildingRects(world));
    expect(spans.length).toBeGreaterThan(0);
    const edge = world.worldSize / 2 - world.config.roadWidth / 2;
    for (const s of spans) {
      const onEdge = [s.a.x, s.a.z, s.b.x, s.b.z].some((v) => Math.abs(v) >= edge);
      expect(onEdge).toBe(true);
    }
    // Unlimited span finds nothing extra: a longer reach would only run into roads
    expect(stringLightSpans(world.streetlights, world.roads, buildingRects(world), Infinity)).toHaveLength(spans.length);
  });

  it("builds one InstancedMesh of bulbs with the christmas theme, tracked for disposal", () => {
    const resources = new ResourceManager();
    const mesh = createStringLights(world, materials(), resources, christmasTheme)!;
    const spans = stringLightSpans(world.streetlights, world.roads, buildingRects(world));
    expect(mesh.count).toBe(stringBulbs(spans).length);
    expect((resources as unknown as { geometries: Set<unknown> }).geometries.size).toBe(1);
  });

  it("builds nothing with the default theme and creates no festive materials", () => {
    const m = materials();
    expect(createStringLights(world, m, new ResourceManager(), defaultTheme)).toBeNull();
    expect((m as unknown as { festive?: unknown }).festive).toBeUndefined();
  });

  it("builds one instanced mesh when pairs exist (synthetic world)", () => {
    const fake = {
      ...world,
      roads: [road("r", 0, 0)],
      streetlights: [light("a", -20, -3.5), light("b", 20, -3.5)],
      fillerBuildings: [],
      towers: [],
    };
    const m = createStringLights(fake, materials(), new ResourceManager(), christmasTheme)!;
    expect(m).toBeInstanceOf(THREE.InstancedMesh);
    expect(m.name).toBe("StringLights");
    expect(m.count).toBe(stringBulbs(stringLightSpans(fake.streetlights, fake.roads, [])).length);
    expect(m.instanceColor).not.toBeNull();
  });
});
