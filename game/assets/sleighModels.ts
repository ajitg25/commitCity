import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SKIN_TONES } from "@/game/entities/Pedestrian";

/**
 * Santa's sleigh and reindeer, built from simple shapes and merged into vertex-coloured
 * geometries. Model space is Y-up, facing +X (the direction of flight).
 */
type Vec3 = [number, number, number];

const RED = "#c4161c";
const DARK_RED = "#8f0f14";
const GOLD = "#f2b632";
const WHITE = "#f8fafc";
const FUR = "#8a5a35";
const DARK_FUR = "#4a2e1b";
const ANTLER = "#d9b98a";
const BLACK = "#1b1b1f";

/** Hips the legs swing from, in reindeer space. */
export const REINDEER_HIPS = { front: 0.42, back: -0.42, y: -0.16 } as const;
/** Rudolph's nose, in reindeer space. */
export const REINDEER_NOSE: Vec3 = [1.4, 0.72, 0];
/** Where the reins leave Santa's hands (z is mirrored) and where they meet a reindeer's harness. */
export const REIN_HAND: Vec3 = [0.72, 1.28, 0.24];
export const REIN_HARNESS: Vec3 = [0.3, 0.2, 0.3];

function paint(geometry: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  g.deleteAttribute("uv");
  const color = new THREE.Color(hex);
  const count = g.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) color.toArray(colors, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** A round bar from a to b. */
function bar(a: Vec3, b: Vec3, r0: number, r1: number, hex: string, sides = 7): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const direction = new THREE.Vector3().subVectors(to, from);
  const g = new THREE.CylinderGeometry(r1, r0, direction.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, hex);
}

function ball(at: Vec3, scale: Vec3, hex: string, detail = 12): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, detail, Math.max(6, Math.round(detail * 0.7)));
  g.scale(...scale);
  g.translate(...at);
  return paint(g, hex);
}

function box(at: Vec3, size: Vec3, hex: string, turn = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(...size);
  g.rotateY(turn);
  g.translate(...at);
  return paint(g, hex);
}

function path(points: Vec3[], radius: number, hex: string): THREE.BufferGeometry[] {
  return points.slice(1).flatMap((p, i) => [bar(points[i], p, radius, radius, hex, 6), ball(p, [radius, radius, radius], hex, 6)]);
}

/** Body, neck, head, antlers and harness; the legs are separate so they can gallop. */
export function createReindeerBodyGeometry(): THREE.BufferGeometry {
  const parts = [
    ball([0, 0.05, 0], [0.72, 0.3, 0.27], FUR),
    ball([0.42, 0.1, 0], [0.32, 0.33, 0.27], FUR),
    bar([0.5, 0.15, 0], [0.92, 0.72, 0], 0.2, 0.13, FUR),
    ball([1.0, 0.8, 0], [0.22, 0.17, 0.15], FUR),
    ball([1.2, 0.74, 0], [0.19, 0.11, 0.11], FUR),
    ball([1.38, 0.72, 0], [0.05, 0.05, 0.05], BLACK, 8),
    ball([-0.74, 0.2, 0], [0.12, 0.1, 0.09], WHITE, 8),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      ball([0.88, 0.92, s * 0.19], [0.05, 0.06, 0.12], FUR, 8),
      ball([1.1, 0.87, s * 0.12], [0.03, 0.03, 0.03], BLACK, 6),
      // Antlers: a swept-back beam with three points
      bar([0.95, 0.93, s * 0.08], [0.8, 1.3, s * 0.3], 0.035, 0.03, ANTLER, 5),
      bar([0.8, 1.3, s * 0.3], [0.88, 1.68, s * 0.4], 0.03, 0.015, ANTLER, 5),
      bar([0.86, 1.15, s * 0.21], [1.1, 1.36, s * 0.26], 0.026, 0.012, ANTLER, 5),
      bar([0.8, 1.32, s * 0.3], [0.6, 1.56, s * 0.36], 0.026, 0.012, ANTLER, 5)
    );
  }
  const strap = new THREE.TorusGeometry(0.31, 0.035, 6, 16);
  strap.rotateY(Math.PI / 2);
  strap.translate(0.28, 0.07, 0);
  parts.push(paint(strap, RED), ball([0.72, 0.2, 0], [0.07, 0.07, 0.07], GOLD, 8));
  return merge(parts);
}

/** One pair of legs (left and right) hanging from the hip at the origin. */
export function createReindeerLegsGeometry(): THREE.BufferGeometry {
  return merge(
    [-1, 1].flatMap((s) => [
      bar([0, 0.05, s * 0.15], [0.03, -0.42, s * 0.15], 0.085, 0.055, FUR, 6),
      bar([0.03, -0.42, s * 0.15], [-0.05, -0.8, s * 0.15], 0.05, 0.038, FUR, 6),
      bar([-0.05, -0.8, s * 0.15], [-0.03, -0.9, s * 0.15], 0.05, 0.06, DARK_FUR, 6),
    ])
  );
}

const SLEIGH_HALF_WIDTH = 0.72;
/** Upper edge of the sleigh's side, back to front; trimmed in gold. */
const RIM: [number, number][] = [[-1.7, 1.5], [-1.4, 1.38], [-1.05, 0.95], [-0.5, 0.78], [0.55, 0.78], [1.0, 1.0], [1.3, 1.35], [1.6, 1.4]];

/** Lights along both upper edges of the sleigh. */
export function sleighLightPositions(): THREE.Vector3[] {
  return [-1, 1].flatMap((s) => RIM.map(([x, y]) => new THREE.Vector3(x, y + 0.05, s * (SLEIGH_HALF_WIDTH + 0.04))));
}

/** The sleigh with its gold runners, a sack of presents, and Santa holding the reins. */
export function createSleighGeometry(): THREE.BufferGeometry {
  const side = new THREE.Shape();
  side.moveTo(-1.35, 0.05);
  for (const [x, y] of RIM) side.lineTo(x, y);
  side.lineTo(1.62, 1.18);
  side.lineTo(1.35, 0.5);
  side.lineTo(0.95, 0.05);
  side.closePath();
  const shell = new THREE.ExtrudeGeometry(side, { depth: SLEIGH_HALF_WIDTH * 2, bevelEnabled: false });
  shell.translate(0, 0, -SLEIGH_HALF_WIDTH);

  const parts = [paint(shell, RED), box([-0.2, 0.3, 0], [2.0, 0.12, SLEIGH_HALF_WIDTH * 2 + 0.06], DARK_RED)];
  for (const s of [-1, 1]) {
    const z = s * SLEIGH_HALF_WIDTH;
    const runner = s * 0.6;
    parts.push(
      ...path(RIM.map(([x, y]): Vec3 => [x, y, z]), 0.055, GOLD),
      ...path([[-1.8, -0.42, runner], [1.35, -0.42, runner], [1.85, -0.25, runner], [2.1, 0.12, runner], [2.02, 0.48, runner], [1.78, 0.52, runner]], 0.05, GOLD),
      bar([-1.0, -0.42, runner], [-0.9, 0.1, runner], 0.04, 0.04, GOLD, 6),
      bar([0.7, -0.42, runner], [0.6, 0.1, runner], 0.04, 0.04, GOLD, 6)
    );
  }

  // Sack and presents
  parts.push(
    ball([-1.0, 1.45, 0], [0.52, 0.66, 0.6], "#7a4a26"),
    bar([-1.0, 1.98, 0], [-1.05, 2.25, 0], 0.16, 0.26, "#8d5a30", 9),
    box([-0.62, 1.92, 0.34], [0.36, 0.36, 0.36], "#1f9d55", 0.4),
    box([-0.62, 1.92, 0.34], [0.38, 0.38, 0.09], WHITE, 0.4),
    box([-1.2, 2.12, -0.38], [0.4, 0.3, 0.34], "#2f6fed", -0.3),
    box([-1.2, 2.12, -0.38], [0.42, 0.32, 0.08], GOLD, -0.3)
  );

  // Santa
  parts.push(
    ball([0.02, 1.22, 0], [0.42, 0.52, 0.42], RED),
    bar([0.02, 1.06, 0], [0.02, 1.16, 0], 0.435, 0.435, BLACK, 16),
    box([0.45, 1.11, 0], [0.05, 0.13, 0.17], GOLD),
    ball([0.07, 1.86, 0], [0.24, 0.25, 0.24], SKIN_TONES[0]),
    ball([0.17, 1.68, 0], [0.22, 0.25, 0.23], WHITE),
    ball([0.31, 1.86, 0], [0.05, 0.045, 0.05], "#e79a86", 8),
    ball([0.27, 1.94, 0.09], [0.028, 0.028, 0.028], BLACK, 6),
    ball([0.27, 1.94, -0.09], [0.028, 0.028, 0.028], BLACK, 6),
    bar([0.05, 1.99, 0], [0.03, 2.08, 0], 0.265, 0.265, WHITE, 14),
    bar([0.03, 2.08, 0], [-0.12, 2.42, 0], 0.23, 0.1, RED, 12),
    bar([-0.12, 2.42, 0], [-0.36, 2.46, 0], 0.1, 0.03, RED, 10),
    ball([-0.4, 2.44, 0], [0.085, 0.085, 0.085], WHITE, 8)
  );
  for (const s of [-1, 1]) {
    parts.push(
      bar([0.05, 1.48, s * 0.36], [0.52, 1.3, s * 0.28], 0.14, 0.11, RED),
      bar([0.52, 1.3, s * 0.28], [0.6, 1.29, s * 0.27], 0.13, 0.13, WHITE),
      ball([0.68, 1.28, s * 0.25], [0.1, 0.1, 0.1], BLACK, 8)
    );
  }
  return merge(parts);
}
