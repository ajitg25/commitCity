export interface TowerHeightConfig {
  baseHeight: number;
  logScale: number;
  exponent: number;
  sceneScale: number;
  minCommits: number;
}

export const DEFAULT_TOWER_HEIGHT_CONFIG: TowerHeightConfig = {
  baseHeight: 5,
  logScale: 7.2,
  exponent: 1.65,
  // Keeps 0-25 commit users as cozy 1-3 story cottages while 1,000-5,000+ soar
  sceneScale: 0.92,
  minCommits: 0,
};

/**
 * Computes the virtual tower height using a smooth power-log formula:
 * H = baseHeight + logScale * (log10(commits + 1) ^ exponent)
 */
export function calculateVirtualTowerHeight(
  commits: number,
  config: TowerHeightConfig = DEFAULT_TOWER_HEIGHT_CONFIG
): number {
  const safeCommits = Math.max(config.minCommits, Math.floor(commits));
  const logTerm = Math.log10(safeCommits + 1);
  const height = config.baseHeight + config.logScale * Math.pow(logTerm, config.exponent);
  return Math.round(height * 10) / 10;
}

/**
 * Converts virtual height into 3D scene world units with clear small-to-big skyline contrast.
 */
export function calculateSceneTowerHeight(
  commits: number,
  config: TowerHeightConfig = DEFAULT_TOWER_HEIGHT_CONFIG
): number {
  const virtualHeight = calculateVirtualTowerHeight(commits, config);
  return Math.round(virtualHeight * config.sceneScale * 100) / 100;
}
