import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { FallingSnow } from "@/game/rendering/FallingSnow";
import {
  DEFAULT_SNOW_VOLUME as V,
  MAX_SNOW_FLAKES,
  clampFlakeCount,
  createSnowState,
  stepSnow,
  wrapAround,
} from "@/game/rendering/snowfall";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { World } from "@/game/world/World";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

// Real materials draw window textures on a canvas, which node has no document for
vi.mock("@/game/rendering/Materials", () => ({
  createCityMaterials: () =>
    new Proxy({}, { get: () => new (require("three").MeshStandardMaterial)() }),
}));

vi.mock("@/game/rendering/TowerLabels", async () => {
  const THREE = await import("three");
  return { TowerLabels: class { group = new THREE.Group(); } };
});

const inside = (s: { count: number; positions: Float32Array }, f: { x: number; y: number; z: number }) => {
  for (let i = 0; i < s.count; i++) {
    const [x, y, z] = [s.positions[i * 3], s.positions[i * 3 + 1], s.positions[i * 3 + 2]];
    if (x < f.x - V.width / 2 || x >= f.x + V.width / 2) return false;
    if (y < f.y - V.height / 2 || y >= f.y + V.height / 2) return false;
    if (z < f.z - V.depth / 2 || z >= f.z + V.depth / 2) return false;
  }
  return true;
};

describe("wrapAround", () => {
  it("keeps values in range and wraps to the far side", () => {
    expect(wrapAround(0, 0, 10)).toBe(0);
    expect(wrapAround(5, 0, 10)).toBe(-5); // upper edge is exclusive
    expect(wrapAround(6, 0, 10)).toBeCloseTo(-4, 10);
    expect(wrapAround(-6, 0, 10)).toBeCloseTo(4, 10);
    expect(wrapAround(23, 20, 10)).toBeCloseTo(23, 10);
    expect(wrapAround(-1000, 20, 10)).toBeGreaterThanOrEqual(15);
    expect(wrapAround(-1000, 20, 10)).toBeLessThan(25);
  });
});

describe("flake count", () => {
  it("never goes over the limit", () => {
    expect(MAX_SNOW_FLAKES).toBeLessThanOrEqual(4000);
    expect(clampFlakeCount(1e9)).toBe(MAX_SNOW_FLAKES);
    expect(clampFlakeCount(Infinity)).toBe(0);
    expect(clampFlakeCount(-5)).toBe(0);
    expect(clampFlakeCount(12.9)).toBe(12);
    expect(createSnowState(99999, { x: 0, y: 0, z: 0 }).count).toBe(MAX_SNOW_FLAKES);
    expect(createSnowState(99999, { x: 0, y: 0, z: 0 }).positions.length).toBe(MAX_SNOW_FLAKES * 3);
  });

  it("is the same after many updates", () => {
    const snow = new FallingSnow(new ResourceManager(), 99999, { x: 0, y: 0, z: 0 });
    for (let i = 0; i < 50; i++) snow.update(0.05, i * 0.05, { x: 0, y: 0, z: 0 }, true);
    expect(snow.points.geometry.getAttribute("position").count).toBeLessThanOrEqual(4000);
  });
});

describe("falling snow", () => {
  it("starts inside the volume", () => {
    const f = { x: 30, y: 10, z: -20 };
    expect(inside(createSnowState(2000, f), f)).toBe(true);
  });

  it("stays inside the volume after many updates", () => {
    const f = { x: 0, y: 40, z: 0 };
    const s = createSnowState(4000, f);
    for (let i = 0; i < 2000; i++) {
      stepSnow(s, 0.05, i * 0.05, f, true);
      if (i % 500 === 0) expect(inside(s, f)).toBe(true);
    }
    expect(inside(s, f)).toBe(true);
    expect(s.positions.every(Number.isFinite)).toBe(true);
  });

  it("stays inside after a huge frame delta", () => {
    const f = { x: 0, y: 40, z: 0 };
    const s = createSnowState(500, f);
    stepSnow(s, 1000, 5, f, true);
    expect(inside(s, f)).toBe(true);
  });

  it("falls, and wraps from the bottom to the top", () => {
    const f = { x: 0, y: 0, z: 0 };
    const s = createSnowState(1, f);
    s.positions[1] = f.y - V.height / 2 + 0.01; // just above the bottom edge
    s.speeds[0] = 3;
    const before = s.positions[1];
    stepSnow(s, 0.1, 0, f, true);
    expect(s.positions[1]).toBeGreaterThan(before); // wrapped to the top, did not fall below
    expect(s.positions[1]).toBeGreaterThan(f.y + V.height / 2 - 1);
    s.positions[1] = 0;
    stepSnow(s, 0.1, 0, f, true);
    expect(s.positions[1]).toBeLessThan(0);
  });

  it("follows the camera: after it moves far away every flake is around the new spot", () => {
    const s = createSnowState(2000, { x: 0, y: 40, z: 0 });
    const far = { x: 900, y: 5, z: -700 };
    stepSnow(s, 0.016, 1, far, true);
    expect(inside(s, far)).toBe(true);
  });

  it("does not move when motion is reduced, but still follows the camera", () => {
    const f = { x: 0, y: 40, z: 0 };
    const s = createSnowState(1000, f);
    const copy = s.positions.slice();
    stepSnow(s, 0.5, 3, f, false);
    expect(Array.from(s.positions)).toEqual(Array.from(copy));
    const far = { x: 500, y: 40, z: 500 };
    stepSnow(s, 0.5, 4, far, false);
    expect(inside(s, far)).toBe(true);
  });

  it("is deterministic", () => {
    const f = { x: 1, y: 2, z: 3 };
    expect(Array.from(createSnowState(100, f).positions)).toEqual(Array.from(createSnowState(100, f).positions));
  });
});

describe("falling snow in the world", () => {
  const data = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 20) });
  const find = (w: World) => {
    let n = 0;
    w.root.traverse((o) => { if (o instanceof THREE.Points && o.name === "FallingSnow") n++; });
    return n;
  };

  it("builds one Points object with the christmas theme and none otherwise", () => {
    expect(find(new World(data, christmasTheme))).toBe(1);
    expect(find(new World(data, defaultTheme))).toBe(0);
    expect(find(new World(data))).toBe(0);
  });

  it("tracks the camera and freezes with reduced motion", () => {
    const w = new World(data, christmasTheme);
    const snow = w.fallingSnow!;
    const focus = new THREE.Vector3(400, 30, -300);
    w.update(0.05, 1, { focus, reducedMotion: false });
    expect(inside(snow.state, focus)).toBe(true);
    const frozen = snow.state.positions.slice();
    w.update(0.05, 2, { focus, reducedMotion: true });
    expect(Array.from(snow.state.positions)).toEqual(Array.from(frozen));
    w.update(0.05, 3, { focus, reducedMotion: false });
    expect(Array.from(snow.state.positions)).not.toEqual(Array.from(frozen));
  });
});
