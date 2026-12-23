import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** In person-model space (origin at the feet) the head top is about here and ~0.3 wide. */
export const HEAD_TOP_Y = 1.34;
export const HEAD_WIDTH = 0.3;

const RED = new THREE.Color("#c81e1e");
const WHITE = new THREE.Color("#f8fafc");

export interface SantaHatDims {
  brim: { y: number; radius: number; height: number };
  cone: { baseY: number; radius: number; height: number };
  pompom: { y: number; radius: number };
  /** Lowest and highest point of the whole hat. */
  bottomY: number;
  topY: number;
}

/** Pure sizing of the hat from the head's top and width. */
export function santaHatDims(headTopY = HEAD_TOP_Y, headWidth = HEAD_WIDTH): SantaHatDims {
  const brimHeight = 0.05;
  const brimRadius = headWidth * 0.56;
  // The brim sits a hair into the hair so it hugs the head instead of floating
  const bottomY = headTopY - 0.04;
  const brimY = bottomY + brimHeight / 2;
  const coneBase = bottomY + brimHeight;
  const coneHeight = 0.3;
  const pompomRadius = 0.05;
  const pompomY = coneBase + coneHeight + pompomRadius * 0.4;
  return {
    brim: { y: brimY, radius: brimRadius, height: brimHeight },
    cone: { baseY: coneBase, radius: headWidth * 0.47, height: coneHeight },
    pompom: { y: pompomY, radius: pompomRadius },
    bottomY,
    topY: pompomY + pompomRadius,
  };
}

function paint(geometry: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/**
 * One merged vertex-coloured hat (red cone, white brim, white pompom) in person-model
 * space, so it can share the head's instance matrix exactly.
 */
export function createSantaHatGeometry(dims = santaHatDims()): THREE.BufferGeometry {
  const cone = new THREE.ConeGeometry(dims.cone.radius, dims.cone.height, 12);
  cone.translate(0, dims.cone.baseY + dims.cone.height / 2, 0);

  const brim = new THREE.CylinderGeometry(dims.brim.radius, dims.brim.radius, dims.brim.height, 14);
  brim.translate(0, dims.brim.y, 0);

  const pompom = new THREE.SphereGeometry(dims.pompom.radius, 8, 6);
  pompom.translate(0, dims.pompom.y, 0);

  const parts = [paint(cone, RED), paint(brim, WHITE), paint(pompom, WHITE)];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}
