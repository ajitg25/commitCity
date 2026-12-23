import * as THREE from "three";

/** Triangles must face at least this far upward (normal.y) to hold snow. */
export const TREE_SNOW_MIN_UP = 0.35;
/** How far the snow sits off the foliage, in model units, so the two never fight for depth. */
export const TREE_SNOW_LIFT = 0.045;

/**
 * Builds the snow for one tree model: a copy of every upward-facing triangle of the foliage,
 * pushed `lift` along its own face normal. It has exactly the foliage's shape, so it cannot
 * float away from it or cut into it, for any variant.
 */
export function createTreeSnowGeometry(
  foliage: THREE.BufferGeometry,
  minUp: number = TREE_SNOW_MIN_UP,
  lift: number = TREE_SNOW_LIFT
): THREE.BufferGeometry {
  const source = foliage.index ? foliage.toNonIndexed() : foliage;
  const pos = source.getAttribute("position");
  const out: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i + 2 < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    if (!(n.y >= minUp)) continue;
    for (const v of [a, b, c]) out.push(v.x + n.x * lift, v.y + n.y * lift, v.z + n.z * lift);
  }
  if (source !== foliage) source.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
