import type { CityConfig } from "@/types/city";

/**
 * Curated initial cities for CommitCity 2026.
 * Notice gridSize (number of city blocks per axis, e.g. 7x7 blocks with 2x2 plots per block = 196 raw plots
 * minus parks/squares -> ~160+ buildable plots per city!).
 */
export const CITIES: readonly CityConfig[] = [
  {
    id: "bengaluru",
    slug: "bengaluru",
    name: "Bengaluru",
    country: "India",
    countryCode: "IND",
    code: "BLR",
    seed: 12345,
    gridSize: 8,
    plotSize: 12,
    roadWidth: 5.5,
    plotsPerBlockSide: 2,
    districtCount: 4,
    buildingStyle: "voxel",
    latitude: 12.9716,
    longitude: 77.5946,
    description: "Garden city tech hub blending lush boulevards with dense innovation towers.",
  },
  {
    id: "san-francisco",
    slug: "san-francisco",
    name: "San Francisco",
    country: "United States",
    countryCode: "USA",
    code: "SFO",
    seed: 54321,
    gridSize: 8,
    plotSize: 12,
    roadWidth: 5.5,
    plotsPerBlockSide: 2,
    districtCount: 4,
    buildingStyle: "modern",
    latitude: 37.7749,
    longitude: -122.4194,
    description: "Bayfront engineering metropolis anchored by skyline monuments and startup blocks.",
  },
  {
    id: "tokyo",
    slug: "tokyo",
    name: "Tokyo",
    country: "Japan",
    countryCode: "JPN",
    code: "TYO",
    seed: 88231,
    gridSize: 8,
    plotSize: 12,
    roadWidth: 5.0,
    plotsPerBlockSide: 2,
    districtCount: 4,
    buildingStyle: "voxel",
    latitude: 35.6762,
    longitude: 139.6503,
    description: "Precision-crafted urban grid packed with high-density craftspeople towers.",
  },
  {
    id: "london",
    slug: "london",
    name: "London",
    country: "United Kingdom",
    countryCode: "GBR",
    code: "LON",
    seed: 44109,
    gridSize: 8,
    plotSize: 12,
    roadWidth: 5.5,
    plotsPerBlockSide: 2,
    districtCount: 4,
    buildingStyle: "modern",
    latitude: 51.5072,
    longitude: -0.1276,
    description: "Historic squares meet sleek fintech and open-source towers along the grid.",
  },
] as const;

export function getCityConfig(cityIdOrSlug: string): CityConfig {
  return (
    CITIES.find((c) => c.id === cityIdOrSlug || c.slug === cityIdOrSlug) ?? CITIES[0]
  );
}
