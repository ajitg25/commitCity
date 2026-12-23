import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { createPlazaTree } from "@/game/rendering/PlazaTree";
import {
  FOUNTAIN_RADIUS,
  LAWN_INSET,
  PLAZA_LIGHT_LIFT,
  PLAZA_MARGIN,
  PLAZA_TREE_RADIUS,
  cityTreeDisc,
  placePlazaTree,
  plazaTreeLights,
  plazaTreeRadiusAt,
  plazaTreeTiers,
} from "@/game/rendering/plazaTreeLayout";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityBlock } from "@/types/city";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const materials = () => {
  const store: Record<string, unknown> = {};
  return new Proxy(store, {
    get: (t, k: string) => (k === "festive" ? t.festive : (t[k] ??= new THREE.MeshStandardMaterial())),
    set: (t, k: string, v) => ((t[k] = v), true),
  }) as unknown as CityMaterialSet;
};

const worlds = [5, 60, 200].map((n) => generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", n) }));

describe("plaza tree placement", () => {
  for (const world of worlds) {
    const square = world.blocks.find((b) => b.isPublicSquare)!;

    it(`is on the lawn, off the fountain and off every road (${world.towers.length} towers)`, () => {
      const spot = placePlazaTree(square, { trees: world.trees })!;
      expect(spot).not.toBeNull();
      // Fountain: the circles keep a margin between them
      expect(Math.hypot(spot.x - square.x, spot.z - square.z)).toBeGreaterThanOrEqual(FOUNTAIN_RADIUS + PLAZA_TREE_RADIUS + PLAZA_MARGIN - 1e-9);
      // Lawn: the whole footprint stays inside the lawn, which is inside the block
      expect(Math.abs(spot.x - square.x) + spot.r).toBeLessThanOrEqual(square.width / 2 - LAWN_INSET);
      expect(Math.abs(spot.z - square.z) + spot.r).toBeLessThanOrEqual(square.depth / 2 - LAWN_INSET);
      // Roads are rectangles: the footprint circle never touches one
      for (const road of world.roads) {
        const halfX = (road.orientation === "horizontal" ? road.length : road.width) / 2;
        const halfZ = (road.orientation === "horizontal" ? road.width : road.length) / 2;
        const dx = Math.max(Math.abs(spot.x - road.x) - halfX, 0);
        const dz = Math.max(Math.abs(spot.z - road.z) - halfZ, 0);
        expect(Math.hypot(dx, dz)).toBeGreaterThan(spot.r);
      }
    });

    it("stays clear of the other trees in the square", () => {
      const spot = placePlazaTree(square, { trees: world.trees })!;
      for (const tree of world.trees) {
        const d = cityTreeDisc(tree);
        expect(Math.hypot(spot.x - d.x, spot.z - d.z)).toBeGreaterThanOrEqual(spot.r + d.r - 1e-9);
      }
    });
  }

  it("keeps clear of benches, and is deterministic", () => {
    const world = worlds[1];
    const square = world.blocks.find((b) => b.isPublicSquare)!;
    const free = placePlazaTree(square, { trees: [] })!;
    const bench = { x: free.x, z: free.z, r: 1 };
    const moved = placePlazaTree(square, { trees: [], benches: [bench] })!;
    expect(Math.hypot(moved.x - bench.x, moved.z - bench.z)).toBeGreaterThanOrEqual(moved.r + bench.r + PLAZA_MARGIN - 1e-9);
    expect(placePlazaTree(square, { trees: [] })).toEqual(free);
  });

  it("returns null rather than overlapping when the square is too small", () => {
    const tiny = { x: 0, z: 0, width: 14, depth: 14 } as CityBlock;
    expect(placePlazaTree(tiny, { trees: [] })).toBeNull();
  });
});

describe("plaza tree lights", () => {
  it("lie just outside the cone surface of their tier and above the ground", () => {
    const tiers = plazaTreeTiers();
    for (const l of plazaTreeLights()) {
      expect(l.y).toBeGreaterThan(0);
      const r = Math.hypot(l.x, l.z);
      const best = Math.min(...tiers.map((t) => Math.abs(r - (plazaTreeRadiusAt(t, l.y) + PLAZA_LIGHT_LIFT))));
      expect(best).toBeLessThan(1e-9);
    }
  });
});

describe("plaza tree in the city", () => {
  const world = worlds[1];

  it("builds a few meshes with the christmas theme: one lit tree, star on top", () => {
    const group = createPlazaTree(world, materials(), new ResourceManager(), christmasTheme)!;
    expect(group.name).toBe("PlazaChristmasTree");
    let meshes = 0;
    group.traverse((o) => o instanceof THREE.Mesh && meshes++);
    expect(meshes).toBeLessThanOrEqual(5); // trunk, tiers, bulbs, star
    const star = group.getObjectByName("PlazaTreeStar")!;
    const tiers = group.getObjectByName("PlazaTreeTiers") as THREE.InstancedMesh;
    expect(tiers.count).toBe(4);
    expect(star.position.y).toBeGreaterThan(plazaTreeTiers().at(-1)!.y + plazaTreeTiers().at(-1)!.height);
    const bulbs = group.getObjectByName("PlazaTreeLights") as THREE.InstancedMesh;
    expect(bulbs.count).toBe(plazaTreeLights().length);
  });

  it("is built with nothing when the theme is default", () => {
    const m = materials();
    expect(createPlazaTree(world, m, new ResourceManager(), defaultTheme)).toBeNull();
    expect((m as unknown as { festive?: unknown }).festive).toBeUndefined();
  });

  it("tracks every geometry and material so they are disposed", () => {
    const resources = new ResourceManager();
    createPlazaTree(world, materials(), resources, christmasTheme);
    const r = resources as unknown as { geometries: Set<unknown>; materials: Set<unknown> };
    expect(r.geometries.size).toBeGreaterThanOrEqual(4);
    expect(r.materials.size).toBeGreaterThanOrEqual(4);
  });
});
