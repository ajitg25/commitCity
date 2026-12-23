import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createTreeModel } from "@/game/assets/natureModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { createInstancedTrees, TREE_GROUND_SINK } from "@/game/rendering/InstancedTrees";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { PINE_LIGHTS_PER_TREE, PINE_LIGHT_LIFT, pineLightPlacements } from "@/game/rendering/pineLights";
import { LightingSystem } from "@/game/systems/LightingSystem";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });
const pines = world.trees.filter((t) => t.variant === "pine");
const foliage = createTreeModel("pine").foliage;
const newMaterials = () => new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) => (k === "festive" ? t.festive : (t[k] ??= new THREE.MeshStandardMaterial())),
  set: (t, k: string, v) => ((t[k] = v), true),
}) as unknown as CityMaterialSet;

describe("pine light placement", () => {
  const lights = pineLightPlacements(world.trees, foliage, TREE_GROUND_SINK);

  it("puts the same number of lights on every pine and none on other trees", () => {
    expect(pines.length).toBeGreaterThan(0);
    expect(lights.length).toBe(pines.length * PINE_LIGHTS_PER_TREE);
    const ids = new Set(pines.map((t) => t.id));
    expect(lights.every((l) => ids.has(l.treeId))).toBe(true);
  });

  it("sits every bulb just off the foliage surface, never inside it or floating", () => {
    const tris: THREE.Triangle[] = [];
    const p = foliage.getAttribute("position");
    for (let i = 0; i + 2 < p.count; i += 3) {
      tris.push(new THREE.Triangle(
        new THREE.Vector3().fromBufferAttribute(p, i),
        new THREE.Vector3().fromBufferAttribute(p, i + 1),
        new THREE.Vector3().fromBufferAttribute(p, i + 2)
      ));
    }
    const tmp = new THREE.Vector3();
    for (const l of lights) {
      const d = Math.min(...tris.map((t) => t.closestPointToPoint(l.local, tmp).distanceTo(l.local)));
      expect(d).toBeLessThanOrEqual(PINE_LIGHT_LIFT + 1e-4);
      expect(d).toBeGreaterThan(0);
    }
  });

  it("keeps the bulbs above the ground and inside each tree's footprint", () => {
    const byId = new Map(pines.map((t) => [t.id, t]));
    for (const l of lights) {
      const t = byId.get(l.treeId)!;
      expect(l.world.y).toBeGreaterThan(t.y);
      expect(Math.hypot(l.world.x - t.x, l.world.z - t.z)).toBeLessThanOrEqual(1.6 * t.scale);
    }
  });

  it("is deterministic and uses palette indices that exist", () => {
    const again = pineLightPlacements(world.trees, foliage, TREE_GROUND_SINK);
    expect(again.map((l) => l.world.toArray())).toEqual(lights.map((l) => l.world.toArray()));
    expect(lights.every((l) => l.colorIndex >= 0 && l.colorIndex < 5)).toBe(true);
  });
});

describe("pine lights in the city", () => {
  it("builds one instanced mesh of bulbs with the christmas theme only", () => {
    const group = createInstancedTrees(world.trees, newMaterials(), new ResourceManager(), christmasTheme);
    const bulbs = group.getObjectByName("PineLights") as THREE.InstancedMesh;
    expect(bulbs.count).toBe(pines.length * PINE_LIGHTS_PER_TREE);
    expect(bulbs.instanceColor).not.toBeNull();
    for (const theme of [defaultTheme, undefined]) {
      const plain = createInstancedTrees(world.trees, newMaterials(), new ResourceManager(), theme);
      expect(plain.getObjectByName("PineLights")).toBeUndefined();
    }
  });

  it("does not create festive materials with the default theme", () => {
    const m = newMaterials();
    createInstancedTrees(world.trees, m, new ResourceManager(), defaultTheme);
    expect(m.festive).toBeUndefined();
  });

  it("is brighter at night than by day through LightingSystem", () => {
    const m = newMaterials();
    createInstancedTrees(world.trees, m, new ResourceManager(), christmasTheme);
    expect(m.festive).toBeDefined();
    const lighting = new LightingSystem(new THREE.Scene(), 200, christmasTheme);
    const scene = new THREE.Scene();
    lighting.applyTimeOfDay(0.5, scene, m); // noon
    const day = m.festive!.lights.color.r;
    lighting.applyTimeOfDay(0.0, scene, m); // midnight
    const night = m.festive!.lights.color.r;
    expect(night).toBeGreaterThan(day);
    expect(day).toBeCloseTo(christmasTheme.festive.lightDay, 5);
    expect(night).toBeCloseTo(christmasTheme.festive.lightNight, 5);
  });
});
