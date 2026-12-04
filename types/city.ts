export type DistrictType = "downtown" | "innovation" | "residential" | "skyline";

export type BuildingStyle = "voxel" | "modern" | "cyber-minimal";

export interface CityConfig {
  id: string;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  code: string;
  seed: number;
  gridSize: number;
  plotSize: number;
  roadWidth: number;
  plotsPerBlockSide: number;
  districtCount: number;
  buildingStyle: BuildingStyle;
  latitude: number;
  longitude: number;
  description: string;
}

export interface Bounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DistrictData {
  id: string;
  cityId: string;
  name: string;
  type: DistrictType;
  seed: number;
  bounds: Bounds2D;
  center: { x: number; z: number };
  groundTint: string;
  accentColor: string;
  description: string;
}

export interface RoadSegment {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  orientation: "horizontal" | "vertical";
  isAvenue: boolean;
}

export interface IntersectionData {
  id: string;
  x: number;
  z: number;
  size: number;
  hasCrosswalk: boolean;
}

export interface CityBlock {
  id: string;
  ring: number;
  blockX: number;
  blockZ: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  districtId: string;
  districtType: DistrictType;
  isPark: boolean;
  isPublicSquare: boolean;
}

export interface PlotData {
  id: string;
  plotCode: string;
  cityId: string;
  ring: number;
  districtId: string;
  districtType: DistrictType;
  blockId: string;
  plotNumber: number;
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  width: number;
  depth: number;
  isOccupied: boolean;
  developerId: string | null;
}

export interface TreeInstanceData {
  id: string;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotationY: number;
  variant: "oak" | "pine" | "voxel";
  foliageColor: string;
}

export interface StreetlightData {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface FillerBuildingData {
  id: string;
  plotId: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  roofColor: string;
  districtType: DistrictType;
  seed: number;
}
