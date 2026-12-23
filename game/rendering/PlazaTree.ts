import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import type { CityTheme } from "@/game/themes/CityTheme";
import type { CityWorldData } from "@/types/game";
import { createBulbGeometry, getFestiveMaterials, setBulbColor } from "./festiveLights";
import type { CityMaterialSet } from "./Materials";
import {
  PLAZA_GROUND_Y,
  PLAZA_TREE,
  placePlazaTree,
  plazaTreeLights,
  plazaTreeTiers,
  plazaTreeTop,
} from "./plazaTreeLayout";

/** Five-point star in the XY plane, centred on the origin, `outer` from centre to tip. */
export function createStarGeometry(outer: number, thickness = 0.25): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : outer * 0.45;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

/**
 * The one big Christmas tree in the public square: a trunk, four stacked cones, a spiral of
 * coloured bulbs and a gold star. Returns null with no public square or no free spot.
 * Only a handful of meshes: trunk, one instanced mesh for the cones, one for the bulbs, the star.
 */
export function createPlazaTree(
  world: CityWorldData,
  materials: CityMaterialSet,
  resources: ResourceManager,
  theme: CityTheme
): THREE.Group | null {
  if (!theme.features.plazaTree) return null;
  const square = world.blocks.find((b) => b.isPublicSquare);
  if (!square) return null;
  const spot = placePlazaTree(square, { trees: world.trees.filter((t) => Math.abs(t.x - square.x) < square.width && Math.abs(t.z - square.z) < square.depth) });
  if (!spot) return null;

  const group = new THREE.Group();
  group.name = "PlazaChristmasTree";
  group.position.set(spot.x, PLAZA_GROUND_Y, spot.z);
  const festive = getFestiveMaterials(materials, resources);

  const trunk = new THREE.Mesh(
    resources.trackGeometry(new THREE.CylinderGeometry(PLAZA_TREE.trunkRadius, PLAZA_TREE.trunkRadius * 1.2, PLAZA_TREE.trunkHeight, 10)),
    resources.trackMaterial(new THREE.MeshStandardMaterial({ color: "#5b3a24", roughness: 0.95 }))
  );
  trunk.position.y = PLAZA_TREE.trunkHeight / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = plazaTreeTiers();
  const cones = new THREE.InstancedMesh(
    resources.trackGeometry(new THREE.ConeGeometry(1, 1, 14)),
    resources.trackMaterial(new THREE.MeshStandardMaterial({ color: "#1d5a3b", roughness: 0.9 })),
    tiers.length
  );
  cones.name = "PlazaTreeTiers";
  cones.castShadow = true;
  cones.receiveShadow = true;
  const dummy = new THREE.Object3D();
  tiers.forEach((tier, i) => {
    dummy.position.set(0, tier.y + tier.height / 2, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(tier.radius, tier.height, tier.radius);
    dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
  });
  cones.instanceMatrix.needsUpdate = true;
  group.add(cones);

  const lights = plazaTreeLights();
  const bulbs = new THREE.InstancedMesh(createBulbGeometry(resources, 0.16), festive.lights, lights.length);
  bulbs.name = "PlazaTreeLights";
  lights.forEach((l, i) => {
    dummy.position.set(l.x, l.y, l.z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    setBulbColor(bulbs, i, theme.festive.palette, l.colorIndex);
  });
  bulbs.instanceMatrix.needsUpdate = true;
  if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  group.add(bulbs);

  const star = new THREE.Mesh(resources.trackGeometry(createStarGeometry(PLAZA_TREE.starSize)), festive.star);
  star.name = "PlazaTreeStar";
  // The star's lowest tip is its two lower points; sit it so the tree's tip is inside the star's body
  star.position.y = plazaTreeTop() + PLAZA_TREE.starSize * 0.55;
  group.add(star);

  return group;
}
