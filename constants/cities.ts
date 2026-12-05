import type { CityConfig } from "@/types/city";

/**
 * Unified Global Gitropolis World configuration.
 * Starts at Ring 0-2 and expands outward in concentric rings indefinitely
 * as new developers join the world without moving any existing plots.
 */
export const GLOBAL_CITY_CONFIG: CityConfig = {
  id: "global",
  slug: "global",
  name: "Gitropolis Global",
  country: "Earth",
  countryCode: "GLB",
  code: "WLD",
  seed: 202601,
  gridSize: 8,
  plotSize: 12,
  roadWidth: 5.5,
  plotsPerBlockSide: 2,
  districtCount: 4,
  buildingStyle: "voxel",
  latitude: 0,
  longitude: 0,
  description:
    "One unified procedural developer metropolis growing outward ring by ring as builders from around the world join.",
};

export const CITIES: readonly CityConfig[] = [GLOBAL_CITY_CONFIG] as const;

export function getCityConfig(_cityIdOrSlug?: string): CityConfig {
  return GLOBAL_CITY_CONFIG;
}
