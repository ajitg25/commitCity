import * as THREE from "three";
import modelData from "./blimpModels.json";

/**
 * Founder airship authored in Blender (see tools/blender/build_blimp.py).
 * Vertex-coloured parts; the propeller is separate so the engine can spin it.
 * Model space is Y-up with the nose pointing +Z and the origin at the envelope centre.
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type BlimpPartName = "envelope" | "fins" | "gondola" | "glass" | "details" | "propeller";

export type BlimpModelGeometry = Record<BlimpPartName, THREE.BufferGeometry>;

/** Propeller axle positions in model space, one per engine pod (match build_blimp.py). */
export const BLIMP_PROPELLERS = [
  [0.95, -2.28, -1.5],
  [-0.95, -2.28, -1.5],
] as const;

function buildGeometry(part: RawPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createBlimpModel(): BlimpModelGeometry {
  const data = modelData as Record<BlimpPartName, RawPart>;
  return {
    envelope: buildGeometry(data.envelope),
    fins: buildGeometry(data.fins),
    gondola: buildGeometry(data.gondola),
    glass: buildGeometry(data.glass),
    details: buildGeometry(data.details),
    propeller: buildGeometry(data.propeller),
  };
}
