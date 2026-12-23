import * as THREE from "three";
import modelData from "./hutModels.json";

/**
 * Simple house shown for developers with zero public commits, authored in Blender
 * (see tools/blender/build_hut.py). Model space is Y-up with the door facing +Z
 * and the origin at ground level in the middle of the house.
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

/** Height of the model in its own units, for hover/selection outlines. */
export const HUT_MODEL_HEIGHT = 0.8;
/** House width relative to the plot footprint. */
export const HUT_PLOT_RATIO = 1.25;

/**
 * Gable roof of the hut in model space: two slopes meeting at a ridge along X.
 * Checked against hutModels.json in tests/snowCaps.test.ts.
 */
export const HUT_ROOF = {
  /** Half the roof length along the ridge (X). */
  halfLength: 0.46,
  /** Z of the eaves, either side of the ridge. */
  eaveZ: 0.37,
  eaveY: 0.47,
  ridgeY: 0.77,
} as const;

export interface HutModelGeometry {
  hut: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
}

function buildGeometry(part: RawPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createHutModel(): HutModelGeometry {
  const data = modelData as Record<keyof HutModelGeometry, RawPart>;
  return { hut: buildGeometry(data.hut), glow: buildGeometry(data.glow) };
}
