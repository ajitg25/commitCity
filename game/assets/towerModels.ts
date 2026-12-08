import * as THREE from "three";
import modelData from "./towerModels.json";

/**
 * Architectural details for developer towers, authored in Blender
 * (see tools/blender/build_towers.py). The tower shaft stays procedural so its height can
 * follow commit counts; everything here keeps a fixed shape.
 *
 * Model space is Y-up with the front facing +Z. Crowns, the entrance and the fins sit in a
 * unit footprint (x, z in -0.5..0.5) that the renderer stretches to the tower; spires use
 * engine units with the origin at their base.
 *
 * Each model is split into three meshes:
 *   body    fixed vertex colours
 *   accent  white vertex colours, tinted per tower with the developer's accent colour
 *   glow    emissive pieces drawn unlit so they stay bright at night
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type TowerModelName =
  | "crownLow"
  | "crownMid"
  | "crownHigh"
  | "spire3"
  | "spire4"
  | "spire5"
  | "entrance"
  | "fins";

export interface TowerModelGeometry {
  body: THREE.BufferGeometry | null;
  accent: THREE.BufferGeometry | null;
  glow: THREE.BufferGeometry | null;
}

/** Height of each crown model, matching the slot the old box crown occupied. */
export const CROWN_HEIGHT = { crownLow: 0.65, crownMid: 0.65, crownHigh: 1.25 } as const;
/** Height of each spire model in engine units. */
export const SPIRE_HEIGHT = { spire3: 2.8, spire4: 5.2, spire5: 7.8 } as const;
/** Entrance model: width 1, height ~0.6, canopy reaches 0.4 in front of the wall. */
export const ENTRANCE_HEIGHT = 0.58;

function buildGeometry(part: RawPart): THREE.BufferGeometry | null {
  if (part.positions.length === 0) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createTowerModel(name: TowerModelName): TowerModelGeometry {
  const data = (modelData as unknown as Record<TowerModelName, Record<keyof TowerModelGeometry, RawPart>>)[name];
  return {
    body: buildGeometry(data.body),
    accent: buildGeometry(data.accent),
    glow: buildGeometry(data.glow),
  };
}
