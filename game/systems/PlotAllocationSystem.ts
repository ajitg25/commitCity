import { hashString } from "@/game/core/SeededRandom";
import type { CityConfig, PlotData } from "@/types/city";
import type { DeveloperProfile } from "@/types/developer";

export interface PlotAssignment {
  developer: DeveloperProfile;
  plot: PlotData;
}

/**
 * Deterministic Plot Allocation System.
 *
 * Key product rule:
 * - Plot ownership and building height are completely independent.
 * - A developer's plot is computed from `(cityConfig.seed, developer.username)` with
 *   deterministic collision probing, NOT from commit count or ranking.
 * - Updating commit counts later will grow/shrink the tower height in-place on the
 *   exact same persistent plot.
 */
export function allocatePlotsDeterministically(
  config: CityConfig,
  plots: PlotData[],
  developers: DeveloperProfile[]
): PlotAssignment[] {
  if (plots.length === 0 || developers.length === 0) {
    return [];
  }

  // Sort developers alphabetically by username so allocation order is stable
  // regardless of how commit rankings change over time.
  const stableDevelopers = [...developers].sort((a, b) =>
    a.username.localeCompare(b.username)
  );

  const assignments: PlotAssignment[] = [];
  const totalPlots = plots.length;

  for (const developer of stableDevelopers) {
    if (assignments.length >= totalPlots) {
      break;
    }

    const startHash = hashString(
      `plot-alloc:${config.id}:${config.seed}:${developer.username.toLowerCase()}`
    );
    let index = startHash % totalPlots;
    let probes = 0;

    // Linear probe with prime-like step for uniform spread across districts
    const step = 7;
    while (plots[index].isOccupied && probes < totalPlots) {
      index = (index + step) % totalPlots;
      probes += 1;
    }

    if (plots[index].isOccupied) {
      continue;
    }

    plots[index].isOccupied = true;
    plots[index].developerId = developer.id;

    assignments.push({
      developer,
      plot: plots[index],
    });
  }

  return assignments;
}
