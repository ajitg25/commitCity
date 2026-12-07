import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { PlotAssignment } from "@/game/systems/PlotAllocationSystem";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import {
  calculateSceneTowerHeight,
  calculateVirtualTowerHeight,
} from "@/lib/calculations/towerHeight";
import type { DistrictType } from "@/types/city";
import type { TowerData } from "@/types/developer";

interface ArchitecturalPalette {
  primary: string;
  secondary: string;
  accent: string;
  window: string;
}

const DISTRICT_PALETTES: Record<DistrictType, ReadonlyArray<ArchitecturalPalette>> = {
  downtown: [
    { primary: "#60a5fa", secondary: "#1e3a8a", accent: "#38bdf8", window: "#fef08a" },
    { primary: "#94a3b8", secondary: "#334155", accent: "#7dd3fc", window: "#e0f2fe" },
    { primary: "#3b82f6", secondary: "#1e293b", accent: "#22d3ee", window: "#fef9c3" },
    { primary: "#cbd5e1", secondary: "#475569", accent: "#60a5fa", window: "#fde68a" },
  ],
  innovation: [
    { primary: "#2dd4bf", secondary: "#115e59", accent: "#5eead4", window: "#fef9c3" },
    { primary: "#38bdf8", secondary: "#0369a1", accent: "#6ee7b7", window: "#fef08a" },
    { primary: "#e2e8f0", secondary: "#0f766e", accent: "#34d399", window: "#bae6fd" },
    { primary: "#34d399", secondary: "#065f46", accent: "#a7f3d0", window: "#fffbeb" },
  ],
  residential: [
    { primary: "#e07a5f", secondary: "#7c2d12", accent: "#f2cc8f", window: "#fef3c7" },
    { primary: "#f2cc8f", secondary: "#92400e", accent: "#fbbf24", window: "#fffbeb" },
    { primary: "#81b29a", secondary: "#1e3a34", accent: "#f4a261", window: "#fef08a" },
    { primary: "#f4a261", secondary: "#7c2d12", accent: "#fde68a", window: "#fef9c3" },
  ],
  skyline: [
    { primary: "#6366f1", secondary: "#312e81", accent: "#fbbf24", window: "#fef08a" },
    { primary: "#818cf8", secondary: "#1e1b4b", accent: "#38bdf8", window: "#e0f2fe" },
    { primary: "#475569", secondary: "#0f172a", accent: "#f59e0b", window: "#fde68a" },
    { primary: "#a78bfa", secondary: "#4c1d95", accent: "#f472b6", window: "#fef3c7" },
  ],
};

/**
 * Generates normalized TowerData entities from persistent plot assignments.
 * Uses cohesive district architectural palettes so the skyline reads naturally
 * while giving every tower unique proportions and silhouettes.
 */
export function generateTowers(assignments: PlotAssignment[]): TowerData[] {
  const towers: TowerData[] = assignments.map(({ developer, plot }) => {
    const appearanceSeed = hashString(
      `tower:${developer.username}:${developer.year}`
    );
    const rng = new SeededRandom(appearanceSeed);
    const tierInfo = getBuildingTier(developer.publicCommits);
    const virtualHeight = calculateVirtualTowerHeight(developer.publicCommits);
    const sceneHeight = calculateSceneTowerHeight(developer.publicCommits);

    const palettePool = DISTRICT_PALETTES[plot.districtType];
    const palette = rng.pick(palettePool);
    const districtAccent = DISTRICT_SPECS[plot.districtType].accentColor;
    // Scale building footprint subtly by tier so starter cottages look compact beside monuments
    const tierFootprintBase =
      tierInfo.tier === 1
        ? 0.62
        : tierInfo.tier === 2
          ? 0.74
          : tierInfo.tier >= 4
            ? 0.88
            : 0.82;
    const widthFactor = rng.range(tierFootprintBase - 0.05, tierFootprintBase + 0.06);
    const depthFactor = rng.range(tierFootprintBase - 0.05, tierFootprintBase + 0.06);

    return {
      id: `tower-${developer.id}`,
      developerId: developer.id,
      developer,
      plotId: plot.id,
      plotCode: plot.plotCode,
      ring: plot.ring,
      districtId: plot.districtId,
      districtType: plot.districtType,
      year: developer.year,
      virtualHeight,
      sceneHeight,
      tier: tierInfo.tier,
      tierName: developer.publicCommits === 0 ? "Humble House" : tierInfo.name,
      appearanceSeed,
      worldX: plot.worldX,
      worldZ: plot.worldZ,
      width: Math.round(plot.width * widthFactor * 100) / 100,
      depth: Math.round(plot.depth * depthFactor * 100) / 100,
      primaryColor: palette.primary,
      secondaryColor: palette.secondary,
      accentColor: tierInfo.tier >= 4 ? tierInfo.badgeColor : districtAccent,
      windowColor: palette.window,
      styleVariant: rng.int(0, 2),
      cityRank: 0,
      isTopTen: false,
      isCrownHolder: false,
    };
  });

  const ranked = [...towers].sort((a, b) => {
    const commitDiff = b.developer.publicCommits - a.developer.publicCommits;
    if (commitDiff !== 0) return commitDiff;
    return a.developer.username.localeCompare(b.developer.username);
  });

  ranked.forEach((tower, idx) => {
    const rank = idx + 1;
    tower.cityRank = rank;
    tower.isTopTen = rank <= 10;
    tower.isCrownHolder = rank === 1;
  });

  return towers;
}
