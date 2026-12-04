import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityConfig, FillerBuildingData, PlotData } from "@/types/city";

/**
 * Fills remaining unoccupied plots with stylized background buildings so the
 * city reads as a dense, living metropolis while keeping developer towers distinct.
 */
export function generateFillerBuildings(
  config: CityConfig,
  plots: PlotData[]
): FillerBuildingData[] {
  const rng = new SeededRandom(hashString(`filler:${config.id}:${config.seed}`));
  const buildings: FillerBuildingData[] = [];

  for (const plot of plots) {
    if (plot.isOccupied) continue;
    const spec = DISTRICT_SPECS[plot.districtType];
    const [minH, maxH] = spec.fillerHeightRange;
    const height = rng.range(minH * 0.65, maxH * 0.8);
    const footprintFactor = rng.range(0.72, 0.88);
    const baseColor = rng.pick(spec.palette);

    buildings.push({
      id: `filler-${plot.id}`,
      plotId: plot.id,
      x: plot.worldX,
      z: plot.worldZ,
      width: plot.width * footprintFactor,
      depth: plot.depth * footprintFactor,
      height,
      color: baseColor,
      roofColor: "#cbd5e1",
      districtType: plot.districtType,
      seed: hashString(plot.id),
    });
  }

  return buildings;
}
