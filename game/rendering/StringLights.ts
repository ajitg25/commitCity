import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import type { CityTheme } from "@/game/themes/CityTheme";
import type { CityWorldData } from "@/types/game";
import { createBulbGeometry, getFestiveMaterials, setBulbColor } from "./festiveLights";
import type { CityMaterialSet } from "./Materials";
import { stringBulbs, stringLightSpans, type Rect } from "./stringLightsLayout";

/** Every building footprint the strings must stay clear of. */
export function buildingRects(world: CityWorldData): Rect[] {
  return [
    ...world.fillerBuildings.map((b) => ({ x: b.x, z: b.z, hx: b.width / 2, hz: b.depth / 2 })),
    ...world.towers.map((t) => ({ x: t.worldX, z: t.worldZ, hx: t.width / 2, hz: t.depth / 2 })),
  ];
}

/**
 * Sagging strings of small coloured bulbs between neighbouring streetlights, as one InstancedMesh.
 * Returns null when the theme has them off or no pair of lights can be joined without crossing
 * a road or a building.
 */
export function createStringLights(
  world: CityWorldData,
  materials: CityMaterialSet,
  resources: ResourceManager,
  theme: CityTheme
): THREE.InstancedMesh | null {
  if (!theme.features.stringLights) return null;
  const spans = stringLightSpans(world.streetlights, world.roads, buildingRects(world));
  const bulbs = stringBulbs(spans);
  if (bulbs.length === 0) return null;

  const mesh = new THREE.InstancedMesh(
    createBulbGeometry(resources, 0.1),
    getFestiveMaterials(materials, resources).lights,
    bulbs.length
  );
  mesh.name = "StringLights";
  const dummy = new THREE.Object3D();
  bulbs.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    setBulbColor(mesh, i, theme.festive.palette, i);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
