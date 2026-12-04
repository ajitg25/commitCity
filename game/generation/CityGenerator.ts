import { getCityConfig } from "@/constants/cities";
import { allocatePlotsDeterministically } from "@/game/systems/PlotAllocationSystem";
import { getMockDevelopersForCity } from "@/lib/data/mockDevelopers";
import type { CityConfig } from "@/types/city";
import type { DeveloperProfile } from "@/types/developer";
import type { CityWorldData } from "@/types/game";
import { generateFillerBuildings } from "./BuildingGenerator";
import { generateDistricts } from "./DistrictGenerator";
import { generateBlocksAndPlots } from "./PlotGenerator";
import { generateRoadNetwork } from "./RoadGenerator";
import { generateTowers } from "./TowerGenerator";
import { generateTrees } from "./TreeGenerator";

export interface GenerateCityOptions {
  cityId?: string;
  config?: CityConfig;
  developers?: DeveloperProfile[];
  minRings?: number;
}

function parseRingFromPlotCode(plotCode?: string): number {
  if (!plotCode) return 0;
  const match = plotCode.match(/-R(\d{2})-/);
  return match ? Number(match[1]) : 0;
}

/**
 * Orchestrates the outward-expanding procedural Global City generation pipeline.
 * Automatically adds perimeter rings whenever the developer population grows
 * so plots never run out and existing inner-ring plots remain invariant.
 */
export function generateCityWorld(
  options: GenerateCityOptions = {}
): CityWorldData {
  const config = options.config ?? getCityConfig(options.cityId ?? "global");
  const developers = options.developers ?? getMockDevelopersForCity(config.id, 140);

  // Determine how many concentric rings are required to house all developers cleanly
  let ringCount = Math.max(3, options.minRings ?? 3);
  for (const dev of developers) {
    const persistedRing = parseRingFromPlotCode(dev.assignedPlotCode);
    if (persistedRing + 1 > ringCount) {
      ringCount = persistedRing + 1;
    }
  }

  let roadNetwork = generateRoadNetwork(config, ringCount);
  let districtsResult = generateDistricts(config, roadNetwork.worldSize);
  let blocksResult = generateBlocksAndPlots(
    config,
    roadNetwork,
    districtsResult.resolveDistrictForBlock
  );

  // Expand outward automatically if developer population exceeds current plot capacity
  while (blocksResult.plots.length < developers.length + 12 && ringCount < 25) {
    ringCount += 1;
    roadNetwork = generateRoadNetwork(config, ringCount);
    districtsResult = generateDistricts(config, roadNetwork.worldSize);
    blocksResult = generateBlocksAndPlots(
      config,
      roadNetwork,
      districtsResult.resolveDistrictForBlock
    );
  }

  const assignments = allocatePlotsDeterministically(
    config,
    blocksResult.plots,
    developers
  );
  const towers = generateTowers(assignments);
  const fillerBuildings = generateFillerBuildings(config, blocksResult.plots);
  const trees = generateTrees(config, blocksResult.blocks);

  const totalCommits = towers.reduce(
    (sum, tower) => sum + tower.developer.publicCommits,
    0
  );

  return {
    config,
    worldSize: roadNetwork.worldSize,
    districts: districtsResult.districts,
    blocks: blocksResult.blocks,
    roads: roadNetwork.roads,
    intersections: roadNetwork.intersections,
    plots: blocksResult.plots,
    fillerBuildings,
    towers,
    trees,
    streetlights: roadNetwork.streetlights,
    stats: {
      totalPlots: blocksResult.plots.length,
      occupiedPlots: assignments.length,
      parkCount: blocksResult.parkCount,
      towerCount: towers.length,
      ringCount: roadNetwork.ringCount,
      totalCommits,
    },
  };
}
