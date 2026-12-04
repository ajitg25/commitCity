import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type {
  CityBlock,
  CityConfig,
  DistrictData,
  PlotData,
} from "@/types/city";
import type { RoadNetworkResult } from "./RoadGenerator";

/**
 * Generates blocks (including parks and the central civic plaza) and subdivides
 * buildable blocks into immutable, ring-ordered PlotData cells.
 * Decisions are keyed strictly by `(config.seed, blockX, blockZ)` so outer ring
 * expansion never mutates earlier plots.
 */
export function generateBlocksAndPlots(
  config: CityConfig,
  roadNetwork: RoadNetworkResult,
  resolveDistrictForBlock: (blockX: number, blockZ: number) => DistrictData
): {
  blocks: CityBlock[];
  plots: PlotData[];
  parkCount: number;
} {
  const blocks: CityBlock[] = [];
  const plots: PlotData[] = [];
  const districtPlotCounters = new Map<string, number>();
  let parkCount = 0;

  for (const origin of roadNetwork.blockOrigins) {
    const district = resolveDistrictForBlock(origin.blockX, origin.blockZ);
    const spec = DISTRICT_SPECS[district.type];
    const blockRng = new SeededRandom(
      hashString(`block:${config.seed}:${origin.blockX}:${origin.blockZ}`)
    );

    const isCenterSquare = origin.blockX === 0 && origin.blockZ === 0;
    const isPark =
      isCenterSquare ||
      (blockRng.chance(spec.parkProbability) &&
        !(origin.blockX === -1 && origin.blockZ === -1));

    if (isPark) {
      parkCount += 1;
    }

    const block: CityBlock = {
      id: `block-${origin.blockX}-${origin.blockZ}`,
      ring: origin.ring,
      blockX: origin.blockX,
      blockZ: origin.blockZ,
      x: origin.centerX,
      z: origin.centerZ,
      width: roadNetwork.blockSpan,
      depth: roadNetwork.blockSpan,
      districtId: district.id,
      districtType: district.type,
      isPark,
      isPublicSquare: isCenterSquare,
    };
    blocks.push(block);

    if (isPark) {
      continue;
    }

    const perSide = config.plotsPerBlockSide;
    const halfSpan = (perSide * config.plotSize) / 2;

    for (let pz = 0; pz < perSide; pz += 1) {
      for (let px = 0; px < perSide; px += 1) {
        const nextNum = (districtPlotCounters.get(district.id) ?? 0) + 1;
        districtPlotCounters.set(district.id, nextNum);

        const worldX =
          origin.centerX - halfSpan + config.plotSize * (px + 0.5);
        const worldZ =
          origin.centerZ - halfSpan + config.plotSize * (pz + 0.5);

        const plotCode = `${config.countryCode}-R${String(origin.ring).padStart(
          2,
          "0"
        )}-${spec.code}-${String(nextNum).padStart(6, "0")}`;

        plots.push({
          id: plotCode,
          plotCode,
          cityId: config.id,
          ring: origin.ring,
          districtId: district.id,
          districtType: district.type,
          blockId: block.id,
          plotNumber: nextNum,
          gridX: origin.blockX * perSide + px,
          gridZ: origin.blockZ * perSide + pz,
          worldX,
          worldZ,
          width: config.plotSize - 1.4,
          depth: config.plotSize - 1.4,
          isOccupied: false,
          developerId: null,
        });
      }
    }
  }

  return { blocks, plots, parkCount };
}
