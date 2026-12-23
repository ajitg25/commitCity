import * as THREE from "three";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { TreeInstanceData } from "@/types/city";

/** Bulbs sit this far off the foliage, along its surface normal (model units). */
export const PINE_LIGHT_LIFT = 0.07;
export const PINE_LIGHTS_PER_TREE = 9;
/** Faces that point down (under a tier) are skipped; lights go on the visible sides and tops. */
const MIN_NORMAL_Y = -0.1;

/** Same transform InstancedTrees gives a tree: ground sink, yaw and uniform scale. */
export function treeMatrix(tree: TreeInstanceData, groundSink: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(tree.x, tree.y - groundSink, tree.z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, tree.rotationY, 0)),
    new THREE.Vector3(tree.scale, tree.scale, tree.scale)
  );
}

export interface PineLight {
  treeId: string;
  /** Position in the tree model's own space. */
  local: THREE.Vector3;
  /** World position, after the tree's transform. */
  world: THREE.Vector3;
  colorIndex: number;
}

interface Face {
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  normal: THREE.Vector3;
  area: number;
}

function outwardFaces(foliage: THREE.BufferGeometry): Face[] {
  const g = foliage.index ? foliage.toNonIndexed() : foliage;
  const p = g.getAttribute("position");
  const faces: Face[] = [];
  for (let i = 0; i + 2 < p.count; i += 3) {
    const t = new THREE.Triangle(
      new THREE.Vector3().fromBufferAttribute(p, i),
      new THREE.Vector3().fromBufferAttribute(p, i + 1),
      new THREE.Vector3().fromBufferAttribute(p, i + 2)
    );
    const normal = t.getNormal(new THREE.Vector3());
    const area = t.getArea();
    if (area > 1e-6 && normal.y >= MIN_NORMAL_Y) faces.push({ a: t.a, b: t.b, c: t.c, normal, area });
  }
  if (g !== foliage) g.dispose();
  return faces;
}

/**
 * Picks bulb positions on the surface of each pine, area-weighted over the visible faces.
 * Each tree has its own seeded stream (from its id), so nothing here touches the city's shared
 * random streams and a tree always gets the same lights.
 */
export function pineLightPlacements(
  trees: TreeInstanceData[],
  pineFoliage: THREE.BufferGeometry,
  groundSink: number,
  perTree: number = PINE_LIGHTS_PER_TREE,
  paletteSize = 5
): PineLight[] {
  const faces = outwardFaces(pineFoliage);
  if (faces.length === 0) return [];
  const total = faces.reduce((s, f) => s + f.area, 0);
  const out: PineLight[] = [];
  for (const tree of trees) {
    if (tree.variant !== "pine") continue;
    const rng = new SeededRandom(hashString(`pine-lights:${tree.id}`));
    const m = treeMatrix(tree, groundSink);
    for (let k = 0; k < perTree; k += 1) {
      let pick = rng.next() * total;
      let face = faces[faces.length - 1];
      for (const f of faces) {
        pick -= f.area;
        if (pick <= 0) {
          face = f;
          break;
        }
      }
      // Uniform point in the triangle
      let u = rng.next();
      let v = rng.next();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const local = new THREE.Vector3()
        .copy(face.a)
        .addScaledVector(new THREE.Vector3().subVectors(face.b, face.a), u)
        .addScaledVector(new THREE.Vector3().subVectors(face.c, face.a), v)
        .addScaledVector(face.normal, PINE_LIGHT_LIFT);
      out.push({
        treeId: tree.id,
        local,
        world: local.clone().applyMatrix4(m),
        colorIndex: Math.floor(rng.next() * paletteSize),
      });
    }
  }
  return out;
}
