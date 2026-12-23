import type { CityBlock, TreeInstanceData } from "@/types/city";

/** Footprint circle on the ground (x, z, radius). */
export interface Disc {
  x: number;
  z: number;
  r: number;
}

/** Radius of the fountain's stone basin (natureModels fountain, x +-4.65). */
export const FOUNTAIN_RADIUS = 4.65;
/** Lawn is inset 1.1 from every block edge (see InstancedBuildings: width - 2.2). */
export const LAWN_INSET = 1.1;
/** Open ground kept between the big tree and the fountain, benches and lawn edge. */
export const PLAZA_MARGIN = 0.7;
/** Ground height of the lawn the tree stands on. */
export const PLAZA_GROUND_Y = 0.4;

export interface PlazaTreeTier {
  /** Height of the cone's base above the ground. */
  y: number;
  height: number;
  radius: number;
}

export const PLAZA_TREE = {
  trunkRadius: 0.5,
  trunkHeight: 1.6,
  tierBase: 0.9,
  tierStep: 2.3,
  tierHeight: 3.1,
  tierRadii: [3.4, 2.7, 2.0, 1.3],
  starSize: 0.75,
} as const;

/** Radius of the widest tier: the tree's footprint. */
export const PLAZA_TREE_RADIUS = PLAZA_TREE.tierRadii[0];

export function plazaTreeTiers(): PlazaTreeTier[] {
  return PLAZA_TREE.tierRadii.map((radius, i) => ({
    y: PLAZA_TREE.tierBase + i * PLAZA_TREE.tierStep,
    height: PLAZA_TREE.tierHeight,
    radius,
  }));
}

/** Height of the tip of the top tier, where the star sits. */
export function plazaTreeTop(): number {
  const tiers = plazaTreeTiers();
  const top = tiers[tiers.length - 1];
  return top.y + top.height;
}

/** Radius of the tree's cone at `y` (0 above its tip). Used to keep lights on the surface. */
export function plazaTreeRadiusAt(tier: PlazaTreeTier, y: number): number {
  const t = (y - tier.y) / tier.height;
  return t < 0 || t > 1 ? 0 : tier.radius * (1 - t);
}

/** How far a bulb floats off the cone surface (horizontally). */
export const PLAZA_LIGHT_LIFT = 0.12;

/**
 * Bulbs winding up each tier in a spiral. Positions are relative to the tree's base centre.
 * `perTier` bulbs per tier, spread from near the tier's bottom edge to near its tip.
 */
export function plazaTreeLights(perTier = 16): { x: number; y: number; z: number; colorIndex: number }[] {
  const out: { x: number; y: number; z: number; colorIndex: number }[] = [];
  let n = 0;
  for (const tier of plazaTreeTiers()) {
    for (let k = 0; k < perTier; k += 1) {
      const t = 0.08 + (k / perTier) * 0.8; // height fraction up the cone
      const y = tier.y + t * tier.height;
      const angle = k * 2.4 + tier.y; // golden-ish step so the spiral never lines up
      const r = plazaTreeRadiusAt(tier, y) + PLAZA_LIGHT_LIFT;
      out.push({ x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, colorIndex: n++ });
    }
  }
  return out;
}

/** Everything the tree must keep clear of, besides the fountain and the lawn edge. */
export interface PlazaObstacles {
  /** Benches or other furniture in the plaza. The city has none today; kept so they are respected if added. */
  benches?: Disc[];
  trees: TreeInstanceData[];
}

/** Approximate canopy radius of a city tree, per variant, from the foliage models. */
const CITY_TREE_RADIUS = { oak: 1.9, pine: 1.45, voxel: 1.05 } as const;

export function cityTreeDisc(tree: TreeInstanceData): Disc {
  return { x: tree.x, z: tree.z, r: CITY_TREE_RADIUS[tree.variant] * tree.scale };
}

/** Gap between two circles: positive when they do not touch. */
const gap = (a: Disc, b: Disc) => Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;

/**
 * Finds a spot for the big tree in a public square: on the lawn, clear of the fountain and any
 * benches by PLAZA_MARGIN, and as far as possible from the square's other trees.
 * Returns null when no spot is clear. Pure and deterministic: no randomness at all.
 */
export function placePlazaTree(square: CityBlock, obstacles: PlazaObstacles): Disc | null {
  const fountain: Disc = { x: square.x, z: square.z, r: FOUNTAIN_RADIUS };
  const hard: Disc[] = [fountain, ...(obstacles.benches ?? [])];
  const soft = obstacles.trees.map(cityTreeDisc).filter((d) => gap({ x: square.x, z: square.z, r: square.width }, d) < 0);
  const halfW = square.width / 2 - LAWN_INSET - PLAZA_TREE_RADIUS - PLAZA_MARGIN;
  const halfD = square.depth / 2 - LAWN_INSET - PLAZA_TREE_RADIUS - PLAZA_MARGIN;
  if (halfW <= 0 || halfD <= 0) return null;

  let best: { disc: Disc; score: number } | null = null;
  const minRadius = FOUNTAIN_RADIUS + PLAZA_TREE_RADIUS + PLAZA_MARGIN;
  for (let ring = 0; ring < 14; ring += 1) {
    const radius = minRadius + ring * 0.5;
    for (let step = 0; step < 48; step += 1) {
      const angle = (step / 48) * Math.PI * 2;
      const disc: Disc = {
        x: square.x + Math.cos(angle) * radius,
        z: square.z + Math.sin(angle) * radius,
        r: PLAZA_TREE_RADIUS,
      };
      if (Math.abs(disc.x - square.x) > halfW || Math.abs(disc.z - square.z) > halfD) continue;
      if (hard.some((h) => gap(disc, h) < PLAZA_MARGIN)) continue;
      // Prefer the spot with the most room around it; closer to the fountain wins ties
      const room = Math.min(Infinity, ...soft.map((s) => gap(disc, s)));
      const score = room - ring * 1e-3;
      if (!best || score > best.score) best = { disc, score };
    }
  }
  return best?.disc ?? null;
}
