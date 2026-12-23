import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import type { CityMaterialSet } from "./Materials";

/** Materials shared by every Christmas light and the plaza star; LightingSystem dims and brightens them. */
export interface FestiveMaterials {
  /** White unlit material; each bulb is tinted by its instance colour. */
  lights: THREE.MeshBasicMaterial;
  star: THREE.MeshStandardMaterial;
  /** Halos around the lights, one material per light group (see festiveGlow.ts). */
  glows?: THREE.ShaderMaterial[];
}

/**
 * Creates the shared festive materials once per material set, tracked for disposal.
 * Nothing calls this with the default theme.
 */
export function getFestiveMaterials(materials: CityMaterialSet, resources: ResourceManager): FestiveMaterials {
  if (!materials.festive) {
    materials.festive = {
      lights: resources.trackMaterial(new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })),
      star: resources.trackMaterial(
        new THREE.MeshStandardMaterial({ color: "#f5c542", emissive: "#ffb21f", emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.4 })
      ),
    };
  }
  return materials.festive;
}

/** Small low-poly bulb of unit size; scale it per instance. */
export function createBulbGeometry(resources: ResourceManager, radius = 0.09): THREE.BufferGeometry {
  return resources.trackGeometry(new THREE.IcosahedronGeometry(radius, 0));
}

/** Writes the palette colour `index` (wrapping) into an instanced mesh's colour slot `slot`. */
export function setBulbColor(mesh: THREE.InstancedMesh, slot: number, palette: readonly string[], index: number): void {
  mesh.setColorAt(slot, new THREE.Color(palette[((index % palette.length) + palette.length) % palette.length]));
}
