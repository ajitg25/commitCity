import type {
  CityConfig,
  IntersectionData,
  RoadSegment,
  StreetlightData,
} from "@/types/city";

export interface RoadNetworkResult {
  worldSize: number;
  blockSpan: number;
  cellPitch: number;
  roads: RoadSegment[];
  intersections: IntersectionData[];
  streetlights: StreetlightData[];
  blockOrigins: Array<{ blockX: number; blockZ: number; centerX: number; centerZ: number }>;
  roadAxisCoords: number[];
}

/**
 * Computes a clean Manhattan-style city grid of blocks separated by roads and avenues.
 * Every block holds `plotsPerBlockSide x plotsPerBlockSide` plots plus sidewalk margin.
 */
export function generateRoadNetwork(config: CityConfig): RoadNetworkResult {
  const sidewalkPadding = 2.0;
  const blockSpan = config.plotSize * config.plotsPerBlockSide + sidewalkPadding * 2;
  const cellPitch = blockSpan + config.roadWidth;
  // N blocks require N+1 perimeter & internal road lines
  const gridCount = config.gridSize;
  const worldSize = gridCount * blockSpan + (gridCount + 1) * config.roadWidth;
  const startCoord = -worldSize / 2;

  const roadAxisCoords: number[] = [];
  for (let i = 0; i <= gridCount; i += 1) {
    roadAxisCoords.push(startCoord + config.roadWidth / 2 + i * cellPitch);
  }

  const roads: RoadSegment[] = [];
  const intersections: IntersectionData[] = [];
  const streetlights: StreetlightData[] = [];
  const midAxis = Math.floor(gridCount / 2);

  // Horizontal & vertical road segments between intersections so roads & intersections don't z-fight
  for (let r = 0; r <= gridCount; r += 1) {
    const zCoord = roadAxisCoords[r];
    const isAvenue = r === midAxis || r === midAxis + 1;

    for (let c = 0; c < gridCount; c += 1) {
      const segX = roadAxisCoords[c] + cellPitch / 2;
      roads.push({
        id: `road-h-${r}-${c}`,
        x: segX,
        z: zCoord,
        width: config.roadWidth,
        length: blockSpan,
        orientation: "horizontal",
        isAvenue,
      });

      // Streetlights along alternating sides of road segments
      const lightOffset = config.roadWidth / 2 + 0.55;
      if ((r + c) % 2 === 0) {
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

  for (let c = 0; c <= gridCount; c += 1) {
    const xCoord = roadAxisCoords[c];
    const isAvenue = c === midAxis || c === midAxis + 1;

    for (let r = 0; r < gridCount; r += 1) {
      const segZ = roadAxisCoords[r] + cellPitch / 2;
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
      if ((c + r) % 2 === 1) {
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

  for (let r = 0; r <= gridCount; r += 1) {
    for (let c = 0; c <= gridCount; c += 1) {
      intersections.push({
        id: `int-${r}-${c}`,
        x: roadAxisCoords[c],
        z: roadAxisCoords[r],
        size: config.roadWidth,
        hasCrosswalk: r > 0 && r < gridCount && c > 0 && c < gridCount,
      });
    }
  }

  const blockOrigins: RoadNetworkResult["blockOrigins"] = [];
  for (let bz = 0; bz < gridCount; bz += 1) {
    for (let bx = 0; bx < gridCount; bx += 1) {
      blockOrigins.push({
        blockX: bx,
        blockZ: bz,
        centerX: roadAxisCoords[bx] + cellPitch / 2,
        centerZ: roadAxisCoords[bz] + cellPitch / 2,
      });
    }
  }

  return {
    worldSize,
    blockSpan,
    cellPitch,
    roads,
    intersections,
    streetlights,
    blockOrigins,
    roadAxisCoords,
  };
}
