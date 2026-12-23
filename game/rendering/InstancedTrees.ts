import * as THREE from "three";
import { createTreeModel, type TreeVariant } from "@/game/assets/natureModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TreeInstanceData } from "@/types/city";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityTheme } from "@/game/themes/CityTheme";
import type { CityMaterialSet } from "./Materials";
import { createBulbGeometry, getFestiveMaterials, setBulbColor } from "./festiveLights";
import { pineLightPlacements } from "./pineLights";
import { createSnowCapMesh } from "./snowCaps";
import { createTreeSnowGeometry } from "./treeSnow";

/** Lifts the model slightly so the root flare sits in the ground, not on it. */
export const TREE_GROUND_SINK = 0.1;

const VARIANTS: TreeVariant[] = ["oak", "pine", "voxel"];

/**
 * Renders all city trees with Blender-built models. Each variant is two
 * InstancedMesh batches (trunks and canopies) so draw calls stay constant
 * regardless of park density. Canopies are tinted per tree.
 */
export function createInstancedTrees(
  trees: TreeInstanceData[],
  materials: CityMaterialSet,
  resources: ResourceManager,
  theme: CityTheme = defaultTheme
): THREE.Group {
  const group = new THREE.Group();
  group.name = "InstancedTrees";

  if (trees.length === 0) return group;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (const variant of VARIANTS) {
    const variantTrees = trees.filter((t) => t.variant === variant);
    if (variantTrees.length === 0) continue;

    const model = createTreeModel(variant);
    const trunkMesh = new THREE.InstancedMesh(
      resources.trackGeometry(model.trunk),
      materials.treeTrunk,
      variantTrees.length
    );
    const foliageMesh = new THREE.InstancedMesh(
      resources.trackGeometry(model.foliage),
      materials.treeFoliage,
      variantTrees.length
    );
    for (const mesh of [trunkMesh, foliageMesh]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    variantTrees.forEach((tree, i) => {
      const s = tree.scale;
      dummy.position.set(tree.x, tree.y - TREE_GROUND_SINK, tree.z);
      dummy.rotation.set(0, tree.rotationY, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      foliageMesh.setMatrixAt(i, dummy.matrix);
      color.set(tree.foliageColor);
      foliageMesh.setColorAt(i, color);
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    foliageMesh.instanceMatrix.needsUpdate = true;
    if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
    group.add(trunkMesh);
    group.add(foliageMesh);

    // Christmas: snow on the upward-facing foliage, instanced with the same transforms
    if (theme.features.treeSnow) {
      const snowMesh = createSnowCapMesh(
        variantTrees.length,
        resources,
        `TreeSnow:${variant}`,
        createTreeSnowGeometry(model.foliage)
      );
      snowMesh.receiveShadow = true;
      variantTrees.forEach((tree, i) => {
        foliageMesh.getMatrixAt(i, dummy.matrix);
        snowMesh.setMatrixAt(i, dummy.matrix);
      });
      snowMesh.instanceMatrix.needsUpdate = true;
      group.add(snowMesh);
    }

    // Christmas: small coloured bulbs on the pines, brightened at night by LightingSystem
    if (variant === "pine" && theme.features.treeLights) {
      const lights = pineLightPlacements(variantTrees, model.foliage, TREE_GROUND_SINK, undefined, theme.festive.palette.length);
      if (lights.length > 0) {
        const bulbs = new THREE.InstancedMesh(
          createBulbGeometry(resources),
          getFestiveMaterials(materials, resources).lights,
          lights.length
        );
        bulbs.name = "PineLights";
        const treeById = new Map(variantTrees.map((t) => [t.id, t]));
        lights.forEach((light, i) => {
          const tree = treeById.get(light.treeId)!;
          dummy.position.copy(light.world);
          dummy.rotation.set(0, tree.rotationY, 0);
          dummy.scale.setScalar(tree.scale);
          dummy.updateMatrix();
          bulbs.setMatrixAt(i, dummy.matrix);
          setBulbColor(bulbs, i, theme.festive.palette, light.colorIndex);
        });
        bulbs.instanceMatrix.needsUpdate = true;
        if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
        group.add(bulbs);
      }
    }
  }

  return group;
}
