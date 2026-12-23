import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";

/** Snow caps are one shared unit box, scaled per roof: centre position plus size. */
export interface SnowCapTransform {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

export const SNOW_CAP_THICKNESS = 0.14;
/** The cap is a little wider than the roof it sits on so it reads as a drift. */
export const SNOW_CAP_OVERHANG = 1.08;
export const SNOW_COLOR = "#f8fafc";

// Filler building geometry as built in InstancedBuildings.ts (body from y 0.34, roof slab on top).
export const FILLER_BASE_Y = 0.34;
export const FILLER_ROOF_CENTER = 0.27;
export const FILLER_ROOF_HEIGHT = 0.55;
export const FILLER_ROOF_INSET = 0.82;

/** Top surface of the slab that roofs a filler building. */
export function fillerRoofTopY(height: number): number {
  return FILLER_BASE_Y + height + FILLER_ROOF_CENTER + FILLER_ROOF_HEIGHT / 2;
}

/** Thin white box resting on a filler building's roof slab. */
export function fillerSnowCap(b: {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
}): SnowCapTransform {
  return {
    x: b.x,
    y: fillerRoofTopY(b.height) + SNOW_CAP_THICKNESS / 2,
    z: b.z,
    sx: b.width * FILLER_ROOF_INSET * SNOW_CAP_OVERHANG,
    sy: SNOW_CAP_THICKNESS,
    sz: b.depth * FILLER_ROOF_INSET * SNOW_CAP_OVERHANG,
  };
}

/** Thin white box resting on top of a tower's upper block (its roof). */
export function towerSnowCap(block: {
  x: number;
  z: number;
  topY: number;
  width: number;
  depth: number;
}): SnowCapTransform {
  return {
    x: block.x,
    y: block.topY + SNOW_CAP_THICKNESS / 2,
    z: block.z,
    sx: block.width * SNOW_CAP_OVERHANG,
    sy: SNOW_CAP_THICKNESS,
    sz: block.depth * SNOW_CAP_OVERHANG,
  };
}

export function applySnowCap(dummy: THREE.Object3D, cap: SnowCapTransform): void {
  dummy.position.set(cap.x, cap.y, cap.z);
  dummy.rotation.set(0, 0, 0);
  dummy.scale.set(cap.sx, cap.sy, cap.sz);
  dummy.updateMatrix();
}

/** One white InstancedMesh with `count` unit boxes; the caller places each instance. */
export function createSnowCapMesh(count: number, resources: ResourceManager, name: string): THREE.InstancedMesh {
  const geometry = resources.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
  const material = resources.trackMaterial(
    new THREE.MeshStandardMaterial({ color: SNOW_COLOR, roughness: 0.92, metalness: 0 })
  );
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.receiveShadow = true;
  return mesh;
}
