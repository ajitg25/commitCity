import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityConfig, DistrictData, DistrictType } from "@/types/city";

/**
 * Generates four stable quadrant-based districts anchored around `(0, 0)`
 * so outer expansion rings inherit the exact same district sectors.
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
  const quadrantDefs = [
    {
      bounds: { minX: -half, maxX: 0, minZ: -half, maxZ: 0 },
      center: { x: -half * 0.45, z: -half * 0.45 },
    },
    {
      bounds: { minX: 0, maxX: half, minZ: -half, maxZ: 0 },
      center: { x: half * 0.45, z: -half * 0.45 },
    },
    {
      bounds: { minX: -half, maxX: 0, minZ: 0, maxZ: half },
      center: { x: -half * 0.45, z: half * 0.45 },
    },
    {
      bounds: { minX: 0, maxX: half, minZ: 0, maxZ: half },
      center: { x: half * 0.45, z: half * 0.45 },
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
    const east = blockX >= 0;
    const south = blockZ >= 0;
    const quadrantIndex = (south ? 2 : 0) + (east ? 1 : 0);
    return districts[quadrantIndex];
  };

  return { districts, resolveDistrictForBlock };
}
