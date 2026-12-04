import type { BuildingTier } from "@/types/developer";

export interface TierDefinition {
  tier: BuildingTier;
  name: string;
  minCommits: number;
  badgeColor: string;
  description: string;
}

export const BUILDING_TIERS: readonly TierDefinition[] = [
  {
    tier: 1,
    name: "Residential Loft",
    minCommits: 0,
    badgeColor: "#60a5fa",
    description: "Cozy starter block for emerging contributors.",
  },
  {
    tier: 2,
    name: "Modern Studio",
    minCommits: 75,
    badgeColor: "#34d399",
    description: "Active builder workspace with stepped terraces.",
  },
  {
    tier: 3,
    name: "Tech Skyscraper",
    minCommits: 300,
    badgeColor: "#fbbf24",
    description: "High-output glass and steel developer high-rise.",
  },
  {
    tier: 4,
    name: "Elite Landmark",
    minCommits: 1000,
    badgeColor: "#f97316",
    description: "Tapered landmark tower with illuminated crown.",
  },
  {
    tier: 5,
    name: "Skyline Monument",
    minCommits: 2500,
    badgeColor: "#a855f7",
    description: "Signature spire reserved for prolific 2026 committers.",
  },
] as const;

export function getBuildingTier(commits: number): TierDefinition {
  const safeCommits = Math.max(0, Math.floor(commits));
  for (let i = BUILDING_TIERS.length - 1; i >= 0; i -= 1) {
    if (safeCommits >= BUILDING_TIERS[i].minCommits) {
      return BUILDING_TIERS[i];
    }
  }
  return BUILDING_TIERS[0];
}
