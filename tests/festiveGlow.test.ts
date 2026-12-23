import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { createInstancedTrees } from "@/game/rendering/InstancedTrees";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { createPlazaTree } from "@/game/rendering/PlazaTree";
import { createStringLights } from "@/game/rendering/StringLights";
import { GLOW_SIZES, addFestiveGlow } from "@/game/rendering/festiveGlow";
import { LightingSystem } from "@/game/systems/LightingSystem";
import type { CityTheme } from "@/game/themes/CityTheme";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });

function build(theme: CityTheme) {
  const materials = new Proxy({} as Record<string, unknown>, {
    get: (t, k: string) => (k === "festive" ? t.festive : (t[k] ??= new THREE.MeshStandardMaterial())),
    set: (t, k: string, v) => ((t[k] = v), true),
  }) as unknown as CityMaterialSet;
  const resources = new ResourceManager();
  const root = new THREE.Group();
  for (const part of [
    createInstancedTrees(world.trees, materials, resources, theme),
    createPlazaTree(world, materials, resources, theme),
    createStringLights(world, materials, resources, theme),
  ]) if (part) root.add(part);
  addFestiveGlow(root, materials, resources);
  const glows: THREE.Points[] = [];
  root.traverse((o) => { if (o instanceof THREE.Points) glows.push(o); });
  return { root, materials, resources, glows };
}

describe("festive glow", () => {
  it("adds one Points object per light group, with one glow on every bulb in the bulb's colour", () => {
    const { root, glows } = build(christmasTheme);
    expect(glows.map((g) => g.name).sort()).toEqual(Object.keys(GLOW_SIZES).map((n) => `${n}Glow`).sort());
    for (const name of ["PineLights", "PlazaTreeLights", "StringLights"]) {
      const bulbs = root.getObjectByName(name) as THREE.InstancedMesh;
      const glow = root.getObjectByName(`${name}Glow`) as THREE.Points;
      const position = glow.geometry.getAttribute("position");
      expect(position.count).toBe(bulbs.count);
      const matrix = new THREE.Matrix4();
      const color = new THREE.Color();
      for (const i of [0, bulbs.count - 1]) {
        bulbs.getMatrixAt(i, matrix);
        const at = new THREE.Vector3().fromBufferAttribute(position, i);
        expect(at.distanceTo(new THREE.Vector3().setFromMatrixPosition(matrix))).toBeLessThan(1e-4);
        bulbs.getColorAt(i, color);
        expect(glow.geometry.getAttribute("glowColor").getX(i)).toBeCloseTo(color.r, 5);
      }
    }
  });

  it("builds nothing with the default theme", () => {
    const { glows, materials } = build(defaultTheme);
    expect(glows).toHaveLength(0);
    expect(materials.festive).toBeUndefined();
  });

  it("is strong at night and faint by day", () => {
    const { glows, materials } = build(christmasTheme);
    const scene = new THREE.Scene();
    const lighting = new LightingSystem(scene, 200, christmasTheme);
    const strengths = () => glows.map((g) => (g.material as THREE.ShaderMaterial).uniforms.uStrength.value as number);
    lighting.applyTimeOfDay(0.5, scene, materials);
    for (const s of strengths()) expect(s).toBeCloseTo(christmasTheme.festive.glowDay, 5);
    lighting.applyTimeOfDay(0, scene, materials);
    for (const s of strengths()) expect(s).toBeCloseTo(christmasTheme.festive.glowNight, 5);
    expect(christmasTheme.festive.glowNight).toBeGreaterThan(christmasTheme.festive.glowDay * 3);
  });

  it("tracks its geometry and materials for disposal", () => {
    const { glows, resources } = build(christmasTheme);
    const disposed = new Set<unknown>();
    for (const g of glows) {
      g.geometry.addEventListener("dispose", () => disposed.add(g.geometry));
      (g.material as THREE.Material).addEventListener("dispose", () => disposed.add(g.material));
    }
    resources.disposeAll();
    expect(disposed.size).toBe(glows.length * 2);
  });
});
