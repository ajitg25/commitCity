import * as THREE from "three";
import type { MaterialLook } from "./CityTheme";

/** Only the fields a theme actually sets, so three.js never sees `undefined`. */
export function lookParams(look: MaterialLook): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  if (look.color !== undefined) params.color = look.color;
  if (look.roughness !== undefined) params.roughness = look.roughness;
  if (look.metalness !== undefined) params.metalness = look.metalness;
  if (look.emissive !== undefined) params.emissive = new THREE.Color(look.emissive);
  if (look.emissiveIntensity !== undefined) params.emissiveIntensity = look.emissiveIntensity;
  if (look.opacity !== undefined) params.opacity = look.opacity;
  return params;
}
