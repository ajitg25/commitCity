import * as THREE from "three";
import modelData from "./natureModels.json";
import type { TreeInstanceData } from "@/types/city";

/**
 * Low-poly trees, plaza fountain, street light and clouds authored in Blender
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

export interface StreetlightModelGeometry {
  pole: THREE.BufferGeometry;
  /** Glowing lens; rendered with the night-reactive lamp material. */
  bulb: THREE.BufferGeometry;
}

/** The lamp arm points along +Z; rotate the instance so +Z faces the road. */
export function createStreetlightModel(): StreetlightModelGeometry {
  const model = modelData.streetlight as Record<
    keyof StreetlightModelGeometry,
    RawPart
  >;
  return {
    pole: buildGeometry(model.pole),
    bulb: buildGeometry(model.bulb),
  };
}

export type CloudVariant = "long" | "tall" | "wisp";

/** Puffy clouds about 30 units wide with a flat base; scale per instance. */
export function createCloudModel(variant: CloudVariant): THREE.BufferGeometry {
  const model = modelData.clouds as Record<CloudVariant, RawPart>;
  return buildGeometry(model[variant]);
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
