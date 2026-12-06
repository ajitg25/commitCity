import * as THREE from "three";
import modelData from "./natureModels.json";
import type { TreeInstanceData } from "@/types/city";

/**
 * Low-poly trees and plaza fountain authored in Blender
 * (see tools/blender/build_nature.py). Origin is at ground level.
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type TreeVariant = TreeInstanceData["variant"];

export interface TreeModelGeometry {
  trunk: THREE.BufferGeometry;
  /** Tinted per instance by the tree's foliage colour. */
  foliage: THREE.BufferGeometry;
}

export interface FountainModelGeometry {
  stone: THREE.BufferGeometry;
  water: THREE.BufferGeometry;
  spray: THREE.BufferGeometry;
}

function buildGeometry(part: RawPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(part.positions, 3)
  );
  geometry.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(part.normals, 3)
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createTreeModel(variant: TreeVariant): TreeModelGeometry {
  const model = modelData.trees[variant] as {
    trunk: RawPart;
    foliage: RawPart;
  };
  return {
    trunk: buildGeometry(model.trunk),
    foliage: buildGeometry(model.foliage),
  };
}

export function createFountainModel(): FountainModelGeometry {
  const model = modelData.fountain as Record<
    keyof FountainModelGeometry,
    RawPart
  >;
  return {
    stone: buildGeometry(model.stone),
    water: buildGeometry(model.water),
    spray: buildGeometry(model.spray),
  };
}
