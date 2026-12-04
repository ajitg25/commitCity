export interface TowerHeightConfig {
  baseHeight: number;
  logScale: number;
  sceneScale: number;
  minCommits: number;
}

export const DEFAULT_TOWER_HEIGHT_CONFIG: TowerHeightConfig = {
  baseHeight: 20,
  logScale: 12,
  // Converts logical meters (20m - 72m) into dramatic 3D skyline units
  sceneScale: 0.85,
  minCommits: 0,
};

/**
 * Computes the virtual tower height using the configurable CommitCity logarithmic formula:
 * H = baseHeight + logScale * log10(commits + 1)
 */
export function calculateVirtualTowerHeight(
  commits: number,
  config: TowerHeightConfig = DEFAULT_TOWER_HEIGHT_CONFIG
): number {
  const safeCommits = Math.max(config.minCommits, Math.floor(commits));
  const height = config.baseHeight + config.logScale * Math.log10(safeCommits + 1);
  return Math.round(height * 10) / 10;
}

/**
 * Converts virtual height into 3D scene world units while preserving visual hierarchy.
 */
export function calculateSceneTowerHeight(
  commits: number,
  config: TowerHeightConfig = DEFAULT_TOWER_HEIGHT_CONFIG
): number {
  const virtualHeight = calculateVirtualTowerHeight(commits, config);
  return Math.round(virtualHeight * config.sceneScale * 100) / 100;
}
