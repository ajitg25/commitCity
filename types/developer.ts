import type { DistrictType } from "./city";

export type BuildingTier = 1 | 2 | 3 | 4 | 5;

export type DataQuality = "verified" | "estimated" | "mock";

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface DeveloperProfile {
  id: string;
  githubUserId: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  profileUrl: string;
  bio: string;
  location: string;
  cityId: string;
  cityName: string;
  country: string;
  assignedPlotCode?: string;
  year: number;
  publicCommits: number;
  dataQuality: DataQuality;
  dataNote?: string;
  primaryLanguage: string;
  topRepo: string;
  streakDays: number;
  calendar?: ContributionDay[];
  lastSyncedAt: string;
  /** When this developer first appeared in Gitropolis (database created_at). */
  joinedAt?: string;
}

export interface TowerData {
  id: string;
  developerId: string;
  developer: DeveloperProfile;
  plotId: string;
  plotCode: string;
  ring: number;
  districtId: string;
  districtType: DistrictType;
  year: number;
  /** Logical height in meters from the Gitropolis logarithmic formula */
  virtualHeight: number;
  /** World-space Y height used by the 3D engine */
  sceneHeight: number;
  tier: BuildingTier;
  tierName: string;
  appearanceSeed: number;
  worldX: number;
  worldZ: number;
  width: number;
  depth: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  windowColor: string;
  styleVariant: number;
  /** Dynamic 1-based rank among all developers currently in the city */
  cityRank: number;
  isTopTen: boolean;
  isCrownHolder: boolean;
}
