import type { RoadSegment, StreetlightData } from "@/types/city";

/** Where a string is tied to a streetlight: the top of the pole, above its base (model y 3.9). */
export const POLE_TOP_HEIGHT = 3.9;
/** Streetlight bases sit on the sidewalk at this height (see InstancedBuildings). */
export const STREETLIGHT_BASE_Y = 0.3;
/**
 * Two lights further apart than this are never strung together. Lit road segments alternate
 * (see RoadGenerator), so same-side neighbours are two block pitches (67 units) apart; the
 * limit has to allow that or no string could exist.
 */
export const MAX_STRING_SPAN = 70;
/** Roughly one bulb every this many units along a string. */
export const BULB_SPACING = 1.6;
/** Sag at the middle of a string, as a share of its length (clamped). */
export const SAG_RATIO = 0.05;
export const MIN_SAG = 0.35;
export const MAX_SAG = 1.4;
/** Free space kept between a string and anything it passes. */
export const CLEARANCE = 0.4;

export interface Rect {
  x: number;
  z: number;
  /** Half extents. */
  hx: number;
  hz: number;
}

export interface StringSpan {
  fromId: string;
  toId: string;
  a: { x: number; y: number; z: number };
  b: { x: number; y: number; z: number };
  length: number;
}

export interface StringBulb {
  x: number;
  y: number;
  z: number;
  spanIndex: number;
}

export function roadRect(road: RoadSegment): Rect {
  const alongX = road.orientation === "horizontal";
  return {
    x: road.x,
    z: road.z,
    hx: (alongX ? road.length : road.width) / 2,
    hz: (alongX ? road.width : road.length) / 2,
  };
}

/** Does the segment (x0,z0)-(x1,z1) touch the rectangle grown by `margin`? Slab method. */
export function segmentTouchesRect(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  rect: Rect,
  margin = 0
): boolean {
  const minX = rect.x - rect.hx - margin;
  const maxX = rect.x + rect.hx + margin;
  const minZ = rect.z - rect.hz - margin;
  const maxZ = rect.z + rect.hz + margin;
  let t0 = 0;
  let t1 = 1;
  for (const [p, d, lo, hi] of [
    [x0, x1 - x0, minX, maxX],
    [z0, z1 - z0, minZ, maxZ],
  ] as const) {
    if (Math.abs(d) < 1e-12) {
      if (p < lo || p > hi) return false;
    } else {
      let ta = (lo - p) / d;
      let tb = (hi - p) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
  }
  return true;
}

interface SideKey {
  key: string;
  along: number;
}

/**
 * Which road a streetlight stands beside and on which side of it, as a key plus its position
 * along the road. Lights on the same side of the same road line share a key.
 */
export function sideOfRoad(light: StreetlightData, roads: RoadSegment[]): SideKey | null {
  const horizontal = Math.abs(Math.sin(light.rotationY)) < 0.5;
  let best: { road: RoadSegment; dist: number } | null = null;
  for (const road of roads) {
    if ((road.orientation === "horizontal") !== horizontal) continue;
    const r = roadRect(road);
    const across = horizontal ? Math.abs(light.z - r.z) - r.hz : Math.abs(light.x - r.x) - r.hx;
    const along = horizontal ? Math.abs(light.x - r.x) - r.hx : Math.abs(light.z - r.z) - r.hz;
    if (along > 0) continue;
    if (!best || across < best.dist) best = { road, dist: across };
  }
  if (!best || best.dist > 2) return null;
  const { road } = best;
  const side = horizontal ? Math.sign(light.z - road.z) : Math.sign(light.x - road.x);
  const line = horizontal ? road.z : road.x;
  return {
    key: `${horizontal ? "h" : "v"}:${line.toFixed(3)}:${side}`,
    along: horizontal ? light.x : light.z,
  };
}

/**
 * Strings join each streetlight to the next one on the same side of the same road, if they are
 * at most `maxSpan` apart and the straight line between them (seen from above) crosses no road
 * and touches no building or other obstacle rectangle.
 */
export function stringLightSpans(
  lights: StreetlightData[],
  roads: RoadSegment[],
  obstacles: Rect[],
  maxSpan: number = MAX_STRING_SPAN
): StringSpan[] {
  const groups = new Map<string, { light: StreetlightData; along: number }[]>();
  for (const light of lights) {
    const side = sideOfRoad(light, roads);
    if (!side) continue;
    const list = groups.get(side.key) ?? [];
    list.push({ light, along: side.along });
    groups.set(side.key, list);
  }
  const roadRects = roads.map(roadRect);
  const spans: StringSpan[] = [];
  for (const key of [...groups.keys()].sort()) {
    const list = groups.get(key)!.sort((p, q) => p.along - q.along);
    for (let i = 0; i + 1 < list.length; i += 1) {
      const a = list[i].light;
      const b = list[i + 1].light;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length > maxSpan || length < 1) continue;
      const blocked = [...roadRects, ...obstacles].some((r) => segmentTouchesRect(a.x, a.z, b.x, b.z, r, 0));
      if (blocked) continue;
      const y = STREETLIGHT_BASE_Y + POLE_TOP_HEIGHT;
      spans.push({ fromId: a.id, toId: b.id, a: { x: a.x, y, z: a.z }, b: { x: b.x, y, z: b.z }, length });
    }
  }
  return spans;
}

/** Sag at the middle of a string of the given length. */
export function sagFor(length: number): number {
  return Math.min(MAX_SAG, Math.max(MIN_SAG, length * SAG_RATIO));
}

/** Height of the string above the straight line between its ends, at fraction t (a parabola). */
export function sagAt(length: number, t: number): number {
  return sagFor(length) * 4 * t * (1 - t);
}

/** Bulbs hanging along every span, following the sag. The two end bulbs are left to the poles. */
export function stringBulbs(spans: StringSpan[]): StringBulb[] {
  const out: StringBulb[] = [];
  spans.forEach((span, spanIndex) => {
    const n = Math.max(2, Math.round(span.length / BULB_SPACING));
    for (let k = 1; k < n; k += 1) {
      const t = k / n;
      out.push({
        x: span.a.x + (span.b.x - span.a.x) * t,
        y: span.a.y + (span.b.y - span.a.y) * t - sagAt(span.length, t),
        z: span.a.z + (span.b.z - span.a.z) * t,
        spanIndex,
      });
    }
  });
  return out;
}
