import * as THREE from "three";
import { SeededRandom } from "@/game/core/SeededRandom";
import { getTowerSummitPosition } from "@/game/rendering/CrownMarker";
import type { CityWorldData } from "@/types/game";

/** Model scale the route's clearances are worked out for. */
export const FLIGHT_SCALE = 1.9;
const WAYPOINTS = 12;
/** Cruise at the height of the tower ranked this high on the leaderboard; taller ones are flown around. */
const CRUISE_LEADERBOARD_RANK = 6;
/** Skids hang ~1.4 (model units) below the body, so keep the body this far above a summit. */
const CLEARANCE = 1.4 * FLIGHT_SCALE + 1.5;
/** Towers within this horizontal distance (body plus tail) force a climb. */
const AVOID_RADIUS = 13 * FLIGHT_SCALE;
/** Max climb/descent: world units of height per unit travelled. */
const CLIMB_SLOPE = 0.45;
export const PROFILE_SAMPLES = 720;

export interface FlightRoute {
  /** Closed horizontal path (y is 0; use the altitude profile for height). */
  curve: THREE.CatmullRomCurve3;
  length: number;
  altitudeProfile: Float32Array;
}

/** Position on the route after travelling `distance` units (wraps, and may be negative). */
export function routePositionAt(route: FlightRoute, distance: number, target: THREE.Vector3): THREE.Vector3 {
  const t = (((distance / route.length) % 1) + 1) % 1;
  route.curve.getPointAt(t, target);
  const f = t * PROFILE_SAMPLES;
  const i0 = Math.floor(f) % PROFILE_SAMPLES;
  target.y = THREE.MathUtils.lerp(route.altitudeProfile[i0], route.altitudeProfile[(i0 + 1) % PROFILE_SAMPLES], f - Math.floor(f));
  return target;
}

/** Smooth closed route over the whole city that steers around, or climbs over, tall towers. */
export function buildFlightRoute(worldData: CityWorldData): FlightRoute {
  let extent = 0;
  const summits = worldData.towers.map((tower) => {
    extent = Math.max(extent, Math.hypot(tower.worldX, tower.worldZ));
    return getTowerSummitPosition(tower).y + (tower.isTopTen ? 4.5 : 0);
  });
  extent = Math.max(extent, worldData.worldSize * 0.3, 60);
  const byRank = worldData.towers
    .map((tower, i) => ({ rank: tower.cityRank, summit: summits[i] }))
    .sort((a, b) => a.rank - b.rank);
  const cruiseTower =
    byRank.find((t) => t.rank === CRUISE_LEADERBOARD_RANK) ??
    byRank[Math.min(CRUISE_LEADERBOARD_RANK, byRank.length) - 1];
  const cruiseLevel = cruiseTower?.summit ?? 20;
  const baseAltitude = cruiseLevel + CLEARANCE;

  const rng = new SeededRandom(`city-helicopter:${worldData.config.id}`);
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < WAYPOINTS; i += 1) {
    const angle = ((i + rng.range(-0.25, 0.25)) / WAYPOINTS) * Math.PI * 2;
    // Alternate wide and tight radii so the route sweeps outskirts and downtown
    const radius = extent * (i % 2 === 0 ? rng.range(0.5, 0.8) : rng.range(0.1, 0.45));
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  let curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
  curve.arcLengthDivisions = 600;

  // Steer the route sideways around towers that rise above cruise height
  const obstacles = worldData.towers.filter((_, i) => summits[i] + CLEARANCE > baseAltitude);
  if (obstacles.length > 0) {
    const margin = AVOID_RADIUS * 1.08;
    const path = curve.getSpacedPoints(96).slice(0, 96);
    const pushOut = () => {
      for (const pt of path) {
        for (const tower of obstacles) {
          const dx = pt.x - tower.worldX;
          const dz = pt.z - tower.worldZ;
          const dist = Math.hypot(dx, dz);
          if (dist < margin) {
            const nx = dist > 1e-3 ? dx / dist : 1;
            const nz = dist > 1e-3 ? dz / dist : 0;
            pt.x = tower.worldX + nx * margin;
            pt.z = tower.worldZ + nz * margin;
          }
        }
      }
    };
    for (let iter = 0; iter < 8; iter += 1) {
      pushOut();
      const prevPts = path.map((pt) => pt.clone());
      path.forEach((pt, i) => {
        const a = prevPts[(i + path.length - 1) % path.length];
        const b = prevPts[(i + 1) % path.length];
        pt.x = pt.x * 0.5 + (a.x + b.x) * 0.25;
        pt.z = pt.z * 0.5 + (a.z + b.z) * 0.25;
      });
    }
    pushOut();
    curve = new THREE.CatmullRomCurve3(path, true, "centripetal");
    curve.arcLengthDivisions = 600;
  }
  const length = Math.max(curve.getLength(), 1);

  // Altitude along the route: cruise level, climbing over any taller tower near the path
  const profile = new Float32Array(PROFILE_SAMPLES);
  const p = new THREE.Vector3();
  for (let i = 0; i < PROFILE_SAMPLES; i += 1) {
    curve.getPointAt(i / PROFILE_SAMPLES, p);
    let y = baseAltitude;
    worldData.towers.forEach((tower, index) => {
      if (Math.hypot(tower.worldX - p.x, tower.worldZ - p.z) <= AVOID_RADIUS) {
        y = Math.max(y, summits[index] + CLEARANCE);
      }
    });
    profile[i] = y;
  }
  // Spread peaks outward so climbs and descents are gradual (two passes cover the wrap-around)
  const step = length / PROFILE_SAMPLES;
  const maxDelta = CLIMB_SLOPE * step;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < PROFILE_SAMPLES * 2; i += 1) {
      const k = i % PROFILE_SAMPLES;
      const prev = (k + PROFILE_SAMPLES - 1) % PROFILE_SAMPLES;
      profile[k] = Math.max(profile[k], profile[prev] - maxDelta);
    }
    for (let i = PROFILE_SAMPLES * 2; i > 0; i -= 1) {
      const k = i % PROFILE_SAMPLES;
      const next = (k + 1) % PROFILE_SAMPLES;
      profile[k] = Math.max(profile[k], profile[next] - maxDelta);
    }
  }
  return { curve, length, altitudeProfile: profile };
}
