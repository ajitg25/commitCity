import * as THREE from "three";
import modelData from "./crownModels.json";

/**
 * Floating crowns for the top-10 towers, authored in Blender
 * (see tools/blender/build_crowns.py). Model space is Y-up with the origin at the centre of
 * the band; the crown is about 3.4 wide.
 *
 * Each model is split into three meshes so the renderer can give them their own materials:
 *   metal   white vertex colours, tinted by the rank's metal colour (gold / silver / bronze)
 *   gem     white vertex colours, tinted by the rank's gem colour and drawn emissive
 *   velvet  fixed vertex colours for the cushion lining (crowns 1-3 only)
 */
interface RawPart {
  positions: number[];
  normals: number[];
  colors: number[];
}

export type CrownModelName = "crown1" | "crown2" | "crown3" | "beacon";

export interface CrownModelGeometry {
  metal: THREE.BufferGeometry | null;
  gem: THREE.BufferGeometry | null;
  velvet: THREE.BufferGeometry | null;
}

function buildGeometry(part: RawPart): THREE.BufferGeometry | null {
  if (part.positions.length === 0) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(part.colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function createCrownModel(name: CrownModelName): CrownModelGeometry {
  const data = (modelData as unknown as Record<CrownModelName, Record<keyof CrownModelGeometry, RawPart>>)[name];
  return {
    metal: buildGeometry(data.metal),
    gem: buildGeometry(data.gem),
    velvet: buildGeometry(data.velvet),
  };
}
