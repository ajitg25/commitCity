import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import type { DistrictType } from "@/types/city";
import type { DeveloperProfile, TowerData } from "@/types/developer";

export interface CityAggregateStats {
  totalDevelopers: number;
  verifiedDevelopers: number;
  estimatedDevelopers: number;
  starterResidents: number;
  totalTowers: number;
  ringCount: number;
  totalPlots: number;
  totalPublicCommits: number;
  verifiedPublicCommits: number;
  tallestHeight: number;
  averageHeight: number;
  topLanguages: Array<{ language: string; count: number; sharePct: number }>;
  districtActivity: Array<{
    districtType: DistrictType;
    label: string;
    towerCount: number;
    totalCommits: number;
    avgHeight: number;
  }>;
  tierDistribution: Array<{
    tier: number;
    name: string;
    count: number;
  }>;
  topTowers: TowerData[];
}

/**
 * Computes strictly database-backed 2026 city statistics for the public
 * `/stats` report page and AI answer engines.
 */
export function computeCityAggregateStats(
  developers: DeveloperProfile[]
): CityAggregateStats {
  const world = generateCityWorld({ cityId: "global", developers });
  const towers = world.towers;

  const verifiedDevelopers = developers.filter(
    (d) => d.dataQuality === "verified"
  ).length;
  const estimatedDevelopers = developers.filter(
    (d) => d.dataQuality === "estimated"
  ).length;
  const starterResidents = developers.filter(
    (d) => d.dataQuality === "mock"
  ).length;

  const verifiedPublicCommits = developers
    .filter((d) => d.dataQuality !== "mock")
    .reduce((sum, d) => sum + d.publicCommits, 0);

  const languageCounts = new Map<string, number>();
  for (const dev of developers) {
    const lang = dev.primaryLanguage?.trim() || "Polyglot";
    languageCounts.set(lang, (languageCounts.get(lang) ?? 0) + 1);
  }
  const topLanguages = Array.from(languageCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([language, count]) => ({
      language,
      count,
      sharePct:
        developers.length > 0
          ? Math.round((count / developers.length) * 1000) / 10
          : 0,
    }));

  const districtBuckets = new Map<
    DistrictType,
    { towerCount: number; totalCommits: number; totalHeight: number }
  >();
  for (const tower of towers) {
    const cur = districtBuckets.get(tower.districtType) ?? {
      towerCount: 0,
      totalCommits: 0,
      totalHeight: 0,
    };
    cur.towerCount += 1;
    cur.totalCommits += tower.developer.publicCommits;
    cur.totalHeight += tower.virtualHeight;
    districtBuckets.set(tower.districtType, cur);
  }

  const districtActivity = (Object.keys(DISTRICT_SPECS) as DistrictType[])
    .map((districtType) => {
      const bucket = districtBuckets.get(districtType) ?? {
        towerCount: 0,
        totalCommits: 0,
        totalHeight: 0,
      };
      return {
        districtType,
        label: DISTRICT_SPECS[districtType].label,
        towerCount: bucket.towerCount,
        totalCommits: bucket.totalCommits,
        avgHeight:
          bucket.towerCount > 0
            ? Math.round((bucket.totalHeight / bucket.towerCount) * 10) / 10
            : 0,
      };
    })
    .sort((a, b) => b.totalCommits - a.totalCommits);

  const tierDistribution = BUILDING_TIERS.map((spec) => ({
    tier: spec.tier,
    name: spec.name,
    count: towers.filter((t) => t.tier === spec.tier).length,
  }));

  const sortedTowers = towers
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits);

  const totalHeight = towers.reduce((sum, t) => sum + t.virtualHeight, 0);

  return {
    totalDevelopers: developers.length,
    verifiedDevelopers,
    estimatedDevelopers,
    starterResidents,
    totalTowers: world.stats.towerCount,
    ringCount: world.stats.ringCount,
    totalPlots: world.stats.totalPlots,
    totalPublicCommits: world.stats.totalCommits,
    verifiedPublicCommits,
    tallestHeight: sortedTowers[0]?.virtualHeight ?? 0,
    averageHeight:
      towers.length > 0 ? Math.round((totalHeight / towers.length) * 10) / 10 : 0,
    topLanguages,
    districtActivity,
    tierDistribution,
    topTowers: sortedTowers.slice(0, 12),
  };
}
