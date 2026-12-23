import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createTreeModel } from "@/game/assets/natureModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { createInstancedTrees } from "@/game/rendering/InstancedTrees";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { TREE_SNOW_LIFT, TREE_SNOW_MIN_UP, createTreeSnowGeometry } from "@/game/rendering/treeSnow";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });
const materials = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as CityMaterialSet;
const VARIANTS = ["oak", "pine", "voxel"] as const;

function triangles(g: THREE.BufferGeometry) {
  const g2 = g.index ? g.toNonIndexed() : g;
  const p = g2.getAttribute("position");
  const out: THREE.Triangle[] = [];
  for (let i = 0; i + 2 < p.count; i += 3) {
    out.push(new THREE.Triangle(
      new THREE.Vector3().fromBufferAttribute(p, i),
      new THREE.Vector3().fromBufferAttribute(p, i + 1),
      new THREE.Vector3().fromBufferAttribute(p, i + 2)
    ));
  }
  return out;
}

describe("tree snow geometry", () => {
  for (const variant of VARIANTS) {
    it(`${variant}: lies on the foliage, facing up, never inside it`, () => {
      const foliage = createTreeModel(variant).foliage;
      const snow = createTreeSnowGeometry(foliage);
      const snowTris = triangles(snow);
      const leafTris = triangles(foliage);
      expect(snowTris.length).toBeGreaterThan(0);
      expect(snowTris.length).toBeLessThan(leafTris.length); // only the upward faces
      const normal = new THREE.Vector3();
      for (const t of snowTris) {
        t.getNormal(normal);
        expect(normal.y).toBeGreaterThanOrEqual(TREE_SNOW_MIN_UP - 1e-6);
        // Sits TREE_SNOW_LIFT above one foliage face's plane and not below any
        const plane = t.getPlane(new THREE.Plane());
        const match = leafTris.some((l) => {
          const lp = l.getPlane(new THREE.Plane());
          return (
            lp.normal.distanceTo(plane.normal) < 1e-3 &&
            Math.abs(lp.distanceToPoint(t.a) - TREE_SNOW_LIFT) < 1e-3 &&
            Math.abs(lp.distanceToPoint(t.b) - TREE_SNOW_LIFT) < 1e-3 &&
            Math.abs(lp.distanceToPoint(t.c) - TREE_SNOW_LIFT) < 1e-3
          );
        });
        expect(match).toBe(true);
      }
    });
  }

  it("keeps the snow within a tiny lift of the foliage's bounds", () => {
    for (const variant of VARIANTS) {
      const foliage = createTreeModel(variant).foliage;
      const fb = new THREE.Box3().setFromBufferAttribute(foliage.getAttribute("position") as THREE.BufferAttribute);
      const sb = new THREE.Box3().setFromBufferAttribute(createTreeSnowGeometry(foliage).getAttribute("position") as THREE.BufferAttribute);
      expect(fb.clone().expandByScalar(TREE_SNOW_LIFT + 1e-6).containsBox(sb)).toBe(true);
    }
  });
});

describe("tree snow in the city", () => {
  it("builds one instance per tree for each variant, on the foliage's own matrices", () => {
    const group = createInstancedTrees(world.trees, materials, new ResourceManager(), christmasTheme);
    for (const variant of VARIANTS) {
      const trees = world.trees.filter((t) => t.variant === variant);
      if (trees.length === 0) continue;
      const snow = group.getObjectByName(`TreeSnow:${variant}`) as THREE.InstancedMesh;
      expect(snow).toBeInstanceOf(THREE.InstancedMesh);
      expect(snow.count).toBe(trees.length);
      const m = new THREE.Matrix4();
      snow.getMatrixAt(0, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      expect(p.x).toBeCloseTo(trees[0].x, 5);
      expect(p.z).toBeCloseTo(trees[0].z, 5);
    }
    // All three variants occur in the test city, or the loop above proves nothing
    expect(new Set(world.trees.map((t) => t.variant)).size).toBe(3);
  });

  it("builds nothing with the default theme", () => {
    for (const theme of [defaultTheme, undefined]) {
      const group = createInstancedTrees(world.trees, materials, new ResourceManager(), theme);
      expect(group.children.some((c) => c.name.startsWith("TreeSnow"))).toBe(false);
    }
  });
});
