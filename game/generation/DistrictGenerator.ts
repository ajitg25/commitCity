import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityConfig, DistrictData, DistrictType } from "@/types/city";

/**
 * Generates deterministic districts across the city footprint.
 * Uses a seeded quadrant assignment with shuffled district types so each city
 * has its own spatial character while remaining 100% deterministic.
 */
export function generateDistricts(
  config: CityConfig,
  worldSize: number
): {
  districts: DistrictData[];
  resolveDistrictForBlock: (blockX: number, blockZ: number) => DistrictData;
} {
  const rng = new SeededRandom(hashString(`districts:${config.id}:${config.seed}`));
  const types: DistrictType[] = rng.shuffle([
    "downtown",
    "innovation",
    "residential",
    "skyline",
  ]);

  const half = worldSize / 2;
  // Slightly offset the district split lines deterministically for organic city sectors
  const splitBlockX = Math.floor(config.gridSize / 2) + rng.int(-1, 1);
  const splitBlockZ = Math.floor(config.gridSize / 2) + rng.int(-1, 1);

  const quadrantDefs = [
    {
      index: 0,
      bounds: { minX: -half, maxX: 0, minZ: -half, maxZ: 0 },
      center: { x: -half * 0.5, z: -half * 0.5 },
    },
    {
      index: 1,
      bounds: { minX: 0, maxX: half, minZ: -half, maxZ: 0 },
      center: { x: half * 0.5, z: -half * 0.5 },
    },
    {
      index: 2,
      bounds: { minX: -half, maxX: 0, minZ: 0, maxZ: half },
      center: { x: -half * 0.5, z: half * 0.5 },
    },
    {
      index: 3,
      bounds: { minX: 0, maxX: half, minZ: 0, maxZ: half },
      center: { x: half * 0.5, z: half * 0.5 },
    },
  ];

  const districts: DistrictData[] = quadrantDefs.map((q, idx) => {
    const type = types[idx];
    const spec = DISTRICT_SPECS[type];
    return {
      id: `${config.id}-${type}`,
      cityId: config.id,
      name: spec.label,
      type,
      seed: hashString(`${config.seed}:${type}`),
      bounds: q.bounds,
      center: q.center,
      groundTint: spec.groundTint,
      accentColor: spec.accentColor,
      description: spec.description,
    };
  });

  const resolveDistrictForBlock = (blockX: number, blockZ: number): DistrictData => {
    const east = blockX >= splitBlockX;
    const south = blockZ >= splitBlockZ;
    const quadrantIndex = (south ? 2 : 0) + (east ? 1 : 0);
    return districts[quadrantIndex];
  };

  return { districts, resolveDistrictForBlock };
}
