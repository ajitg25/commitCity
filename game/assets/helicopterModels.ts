import * as THREE from "three";
import modelData from "./helicopterModels.json";

/**
 * Sponsor helicopter authored in Blender (see tools/blender/build_helicopter.py).
 * Vertex-coloured parts; the rotors are separate so the engine can spin them.
 * Model space is Y-up with the nose pointing +Z and the origin at the body centre.
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type HelicopterPartName =
  | "fuselage"
  | "glass"
  | "details"
  | "hard"
  | "mainRotor"
  | "tailRotor";

export type HelicopterModelGeometry = Record<HelicopterPartName, THREE.BufferGeometry>;

/** Rotor axle positions in model space (must match tools/blender/build_helicopter.py). */
export const HELICOPTER_ROTORS = {
  main: [0, 1.5, -0.1],
  tail: [0.16, 0.85, -4.3],
} as const;

function buildGeometry(part: RawPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createHelicopterModel(): HelicopterModelGeometry {
  const data = modelData as Record<HelicopterPartName, RawPart>;
  return {
    fuselage: buildGeometry(data.fuselage),
    glass: buildGeometry(data.glass),
    details: buildGeometry(data.details),
    hard: buildGeometry(data.hard),
    mainRotor: buildGeometry(data.mainRotor),
    tailRotor: buildGeometry(data.tailRotor),
  };
}
