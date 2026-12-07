import * as THREE from "three";
import modelData from "./trafficModels.json";

/**
 * Low-poly traffic models authored in Blender (see tools/blender/build_models.py).
 * Cars split into a tintable `body` (paint, coloured per instance) and fixed-colour
 * `details` (wheels, glass, lights). The person splits into torso, head, hair, legs
 * and arms, each tinted per instance. All models face +Z, origin at ground level.
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type PersonPartName = "torso" | "head" | "hair" | "legs" | "arms";

/** Legs and arms hang from their joint at the origin so they can swing. */
export type PersonModelGeometry = Record<PersonPartName, THREE.BufferGeometry>;

/** Joint positions in model space (must match tools/blender/build_models.py). */
export const PERSON_JOINTS = {
  hipY: 0.56,
  hipX: 0.095,
  shoulderY: 0.96,
  shoulderX: 0.245,
} as const;

export interface TrafficModelGeometry {
  body: THREE.BufferGeometry;
  details: THREE.BufferGeometry;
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

export function createCarModel(): TrafficModelGeometry {
  const model = modelData.car as { body: RawPart; details: RawPart };
  return {
    body: buildGeometry(model.body),
    details: buildGeometry(model.details),
  };
}

export function createPersonModel(): PersonModelGeometry {
  const model = modelData.person as Record<PersonPartName, RawPart>;
  return {
    torso: buildGeometry(model.torso),
    head: buildGeometry(model.head),
    hair: buildGeometry(model.hair),
    legs: buildGeometry(model.legs),
    arms: buildGeometry(model.arms),
  };
}
