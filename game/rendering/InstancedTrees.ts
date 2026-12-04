import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TreeInstanceData } from "@/types/city";
import type { CityMaterialSet } from "./Materials";

/**
 * Renders all city trees using two InstancedMesh batches (trunks + canopies)
 * for minimal draw calls regardless of park density.
 */
export function createInstancedTrees(
  trees: TreeInstanceData[],
  materials: CityMaterialSet,
  resources: ResourceManager
): THREE.Group {
  const group = new THREE.Group();
  group.name = "InstancedTrees";

  if (trees.length === 0) return group;

  const trunkGeo = resources.trackGeometry(new THREE.BoxGeometry(0.55, 1.8, 0.55));
  const voxelCanopyGeo = resources.trackGeometry(new THREE.BoxGeometry(2.1, 2.2, 2.1));
  const pineCanopyGeo = resources.trackGeometry(new THREE.ConeGeometry(1.35, 3.0, 6));

  const trunkMesh = new THREE.InstancedMesh(trunkGeo, materials.treeTrunk, trees.length);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;

  const voxelTrees = trees.filter((t) => t.variant !== "pine");
  const pineTrees = trees.filter((t) => t.variant === "pine");

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  trees.forEach((tree, i) => {
    const s = tree.scale;
    dummy.position.set(tree.x, tree.y + 0.9 * s, tree.z);
    dummy.rotation.set(0, tree.rotationY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  group.add(trunkMesh);

  if (voxelTrees.length > 0) {
    const voxelMesh = new THREE.InstancedMesh(
      voxelCanopyGeo,
      materials.treeFoliage,
      voxelTrees.length
    );
    voxelMesh.castShadow = true;
    voxelMesh.receiveShadow = true;

    voxelTrees.forEach((tree, i) => {
      const s = tree.scale;
      dummy.position.set(tree.x, tree.y + 2.4 * s, tree.z);
      dummy.rotation.set(0, tree.rotationY, 0);
      dummy.scale.set(s, s * (tree.variant === "oak" ? 0.95 : 1.15), s);
      dummy.updateMatrix();
      voxelMesh.setMatrixAt(i, dummy.matrix);
      color.set(tree.foliageColor);
      voxelMesh.setColorAt(i, color);
    });
    voxelMesh.instanceMatrix.needsUpdate = true;
    if (voxelMesh.instanceColor) voxelMesh.instanceColor.needsUpdate = true;
    group.add(voxelMesh);
  }

  if (pineTrees.length > 0) {
    const pineMesh = new THREE.InstancedMesh(
      pineCanopyGeo,
      materials.treeFoliage,
      pineTrees.length
    );
    pineMesh.castShadow = true;
    pineMesh.receiveShadow = true;

    pineTrees.forEach((tree, i) => {
      const s = tree.scale;
      dummy.position.set(tree.x, tree.y + 2.8 * s, tree.z);
      dummy.rotation.set(0, tree.rotationY, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      pineMesh.setMatrixAt(i, dummy.matrix);
      color.set(tree.foliageColor);
      pineMesh.setColorAt(i, color);
    });
    pineMesh.instanceMatrix.needsUpdate = true;
    if (pineMesh.instanceColor) pineMesh.instanceColor.needsUpdate = true;
    group.add(pineMesh);
  }

  return group;
}
