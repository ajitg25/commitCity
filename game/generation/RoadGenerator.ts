import type {
  CityConfig,
  IntersectionData,
  RoadSegment,
  StreetlightData,
} from "@/types/city";

export interface BlockOrigin {
  ring: number;
  blockX: number;
  blockZ: number;
  centerX: number;
  centerZ: number;
}

export interface RoadNetworkResult {
  ringCount: number;
  maxRing: number;
  worldSize: number;
  blockSpan: number;
  cellPitch: number;
  roads: RoadSegment[];
  intersections: IntersectionData[];
  streetlights: StreetlightData[];
  blockOrigins: BlockOrigin[];
}

export function getBlockRing(blockX: number, blockZ: number): number {
  const rx = blockX < 0 ? -blockX - 2 : blockX - 1;
  const rz = blockZ < 0 ? -blockZ - 2 : blockZ - 1;
  return Math.max(0, rx, rz);
}

/**
 * Generates an origin-centered Manhattan road grid organized in concentric rings.
 * Because block `(bx, bz)` maps to fixed world coordinates `(bx + 0.5) * cellPitch`,
 * adding outer rings `k+1, k+2, ...` never shifts any existing block or plot.
 */
export function generateRoadNetwork(
  config: CityConfig,
  ringCount = 3
): RoadNetworkResult {
  const safeRings = Math.max(1, ringCount);
  const maxRing = safeRings - 1;
  const minBlock = -(maxRing + 2);
  const maxBlock = maxRing + 1;
  const axisBlocks = maxBlock - minBlock + 1;

  const sidewalkPadding = 2.0;
  const blockSpan = config.plotSize * config.plotsPerBlockSide + sidewalkPadding * 2;
  const cellPitch = blockSpan + config.roadWidth;
  const worldSize = axisBlocks * blockSpan + (axisBlocks + 1) * config.roadWidth;

  // Road lines sit at `(k) * cellPitch` for k = minBlock .. maxBlock + 1
  //Wait: block (bx, bz) has center (bx + 0.5) * cellPitch, so its road borders sit at bx * cellPitch and (bx + 1) * cellPitch!
  const roads: RoadSegment[] = [];
  const intersections: IntersectionData[] = [];
  const streetlights: StreetlightData[] = [];

  for (let r = minBlock; r <= maxBlock + 1; r += 1) {
    const zCoord = r * cellPitch;
    const isAvenue = r === 0;

    for (let c = minBlock; c <= maxBlock; c += 1) {
      const segX = (c + 0.5) * cellPitch;
      roads.push({
        id: `road-h-${r}-${c}`,
        x: segX,
        z: zCoord,
        width: config.roadWidth,
        length: blockSpan,
        orientation: "horizontal",
        isAvenue,
      });

      const lightOffset = config.roadWidth / 2 + 0.55;
      if (Math.abs(r + c) % 2 === 0) {
        streetlights.push({
          id: `light-h-${r}-${c}-a`,
          x: segX - blockSpan * 0.25,
          z: zCoord - lightOffset,
          rotationY: 0,
        });
        streetlights.push({
          id: `light-h-${r}-${c}-b`,
          x: segX + blockSpan * 0.25,
          z: zCoord + lightOffset,
          rotationY: Math.PI,
        });
      }
    }
  }

  for (let c = minBlock; c <= maxBlock + 1; c += 1) {
    const xCoord = c * cellPitch;
    const isAvenue = c === 0;

    for (let r = minBlock; r <= maxBlock; r += 1) {
      const segZ = (r + 0.5) * cellPitch;
      roads.push({
        id: `road-v-${c}-${r}`,
        x: xCoord,
        z: segZ,
        width: config.roadWidth,
        length: blockSpan,
        orientation: "vertical",
        isAvenue,
      });

      const lightOffset = config.roadWidth / 2 + 0.55;
      if (Math.abs(c + r) % 2 === 1) {
        streetlights.push({
          id: `light-v-${c}-${r}-a`,
          x: xCoord - lightOffset,
          z: segZ - blockSpan * 0.25,
          rotationY: Math.PI / 2,
        });
        streetlights.push({
          id: `light-v-${c}-${r}-b`,
          x: xCoord + lightOffset,
          z: segZ + blockSpan * 0.25,
          rotationY: -Math.PI / 2,
        });
      }
    }
  }

  for (let r = minBlock; r <= maxBlock + 1; r += 1) {
    for (let c = minBlock; c <= maxBlock + 1; c += 1) {
      intersections.push({
        id: `int-${r}-${c}`,
        x: c * cellPitch,
        z: r * cellPitch,
        size: config.roadWidth,
        hasCrosswalk:
          r > minBlock && r <= maxBlock && c > minBlock && c <= maxBlock,
      });
    }
  }

  const blockOrigins: BlockOrigin[] = [];
  for (let bz = minBlock; bz <= maxBlock; bz += 1) {
    for (let bx = minBlock; bx <= maxBlock; bx += 1) {
      blockOrigins.push({
        ring: getBlockRing(bx, bz),
        blockX: bx,
        blockZ: bz,
        centerX: (bx + 0.5) * cellPitch,
        centerZ: (bz + 0.5) * cellPitch,
      });
    }
  }

  // Order blocks deterministically from Ring 0 outward so inner ring indices stay stable
  blockOrigins.sort((a, b) => {
    if (a.ring !== b.ring) return a.ring - b.ring;
    if (a.blockZ !== b.blockZ) return a.blockZ - b.blockZ;
    return a.blockX - b.blockX;
  });

  return {
    ringCount: safeRings,
    maxRing,
    worldSize,
    blockSpan,
    cellPitch,
    roads,
    intersections,
    streetlights,
    blockOrigins,
  };
}
