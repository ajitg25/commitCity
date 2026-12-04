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
}

/**
 * Orchestrates the 10-step procedural city generation pipeline:
 * 1. Compute city bounds & road network
 * 2. Assign deterministic district sectors
 * 3. Create blocks & reserve parks / public squares
 * 4. Divide buildable blocks into numbered plots
 * 5. Allocate persistent plots to developers
 * 6. Generate developer towers (height + tier + deterministic variation)
 * 7. Generate background filler buildings on remaining plots
 * 8. Place trees & greenery
 * 9. Collect streetlights & intersection metadata
 * 10. Package normalized CityWorldData for the 3D engine and HUD
 */
export function generateCityWorld(
  options: GenerateCityOptions = {}
): CityWorldData {
  const config = options.config ?? getCityConfig(options.cityId ?? "bengaluru");
  const developers = options.developers ?? getMockDevelopersForCity(config.id, 124);

  const roadNetwork = generateRoadNetwork(config);
  const { districts, resolveDistrictForBlock } = generateDistricts(
    config,
    roadNetwork.worldSize
  );

  const { blocks, plots, parkCount } = generateBlocksAndPlots(
    config,
    roadNetwork,
    resolveDistrictForBlock
  );

  const assignments = allocatePlotsDeterministically(config, plots, developers);
  const towers = generateTowers(assignments);
  const fillerBuildings = generateFillerBuildings(config, plots);
  const trees = generateTrees(config, blocks);

  const totalCommits = towers.reduce(
    (sum, tower) => sum + tower.developer.publicCommits,
    0
  );

  return {
    config,
    worldSize: roadNetwork.worldSize,
    districts,
    blocks,
    roads: roadNetwork.roads,
    intersections: roadNetwork.intersections,
    plots,
    fillerBuildings,
    towers,
    trees,
    streetlights: roadNetwork.streetlights,
    stats: {
      totalPlots: plots.length,
      occupiedPlots: assignments.length,
      parkCount,
      towerCount: towers.length,
      totalCommits,
    },
  };
}
