import { hashString } from "@/game/core/SeededRandom";
import type { CityConfig, PlotData } from "@/types/city";
import type { DeveloperProfile } from "@/types/developer";

export interface PlotAssignment {
  developer: DeveloperProfile;
  plot: PlotData;
}

/**
 * Ring-Stable Deterministic Plot Allocation System.
 *
 * Guarantees:
 * 1. If a developer already has a database-persisted `assignedPlotCode`, that exact plot is locked.
 * 2. Otherwise, developers fill Ring 0, then Ring 1, then Ring 2... in deterministic batches.
 *    Adding new developers into outer rings NEVER shifts any developer in inner rings.
 * 3. Plot placement is completely independent of commit count or ranking.
 */
export function allocatePlotsDeterministically(
  config: CityConfig,
  plots: PlotData[],
  developers: DeveloperProfile[]
): PlotAssignment[] {
  if (plots.length === 0 || developers.length === 0) {
    return [];
  }

  const plotByCode = new Map<string, PlotData>();
  const plotsByRing = new Map<number, PlotData[]>();
  for (const plot of plots) {
    plotByCode.set(plot.plotCode, plot);
    const list = plotsByRing.get(plot.ring) ?? [];
    list.push(plot);
    plotsByRing.set(plot.ring, list);
  }
  const sortedRings = Array.from(plotsByRing.keys()).sort((a, b) => a - b);

  const assignments: PlotAssignment[] = [];
  const unassigned: DeveloperProfile[] = [];

  // Phase A: Restore persisted plot assignments first so saved positions never move
  for (const developer of developers) {
    if (developer.assignedPlotCode) {
      const exactPlot = plotByCode.get(developer.assignedPlotCode);
      if (exactPlot && !exactPlot.isOccupied) {
        exactPlot.isOccupied = true;
        exactPlot.developerId = developer.id;
        assignments.push({ developer, plot: exactPlot });
        continue;
      }
    }
    unassigned.push(developer);
  }

  // Phase B: Allocate remaining developers deterministically ring-by-ring
  const stableUnassigned = [...unassigned].sort((a, b) =>
    a.username.localeCompare(b.username)
  );

  let ringCursor = 0;

  for (const developer of stableUnassigned) {
    // Advance ringCursor to the earliest ring that still has an unoccupied plot
    while (ringCursor < sortedRings.length) {
      const ringPlots = plotsByRing.get(sortedRings[ringCursor])!;
      if (ringPlots.some((p) => !p.isOccupied)) {
        break;
      }
      ringCursor += 1;
    }

    if (ringCursor >= sortedRings.length) {
      break;
    }

    const activeRing = sortedRings[ringCursor];
    const ringPlots = plotsByRing.get(activeRing)!;
    const ringLen = ringPlots.length;

    const startHash = hashString(
      `plot-alloc:${config.id}:${config.seed}:r${activeRing}:${developer.username.toLowerCase()}`
    );
    let idx = startHash % ringLen;
    let probes = 0;

    while (ringPlots[idx].isOccupied && probes < ringLen) {
      idx = (idx + 7) % ringLen;
      probes += 1;
    }

    if (ringPlots[idx].isOccupied) {
      const fallback = ringPlots.find((p) => !p.isOccupied);
      if (!fallback) continue;
      fallback.isOccupied = true;
      fallback.developerId = developer.id;
      assignments.push({ developer, plot: fallback });
    } else {
      ringPlots[idx].isOccupied = true;
      ringPlots[idx].developerId = developer.id;
      assignments.push({ developer, plot: ringPlots[idx] });
    }
  }

  return assignments;
}
