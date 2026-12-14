import type {
  CityBlock,
  CityConfig,
  DistrictData,
  FillerBuildingData,
  IntersectionData,
  PlotData,
  RoadSegment,
  StreetlightData,
  TreeInstanceData,
} from "./city";
import type { TowerData } from "./developer";
import type { ResidentAvatar } from "./resident";

export type TimeOfDayMode = "day" | "sunset" | "night" | "cycle";

export type CameraMode = "orbit" | "fly" | "tour" | "walk";

export interface CameraTelemetry {
  mode: CameraMode;
  x: number;
  y: number;
  z: number;
  yaw: number;
  flySpeed: number;
  altitude: number;
}

export interface CityWorldData {
  config: CityConfig;
  worldSize: number;
  districts: DistrictData[];
  blocks: CityBlock[];
  roads: RoadSegment[];
  intersections: IntersectionData[];
  plots: PlotData[];
  fillerBuildings: FillerBuildingData[];
  towers: TowerData[];
  trees: TreeInstanceData[];
  streetlights: StreetlightData[];
  stats: {
    totalPlots: number;
    occupiedPlots: number;
    parkCount: number;
    towerCount: number;
    ringCount: number;
    totalCommits: number;
  };
}

export interface HoveredTowerInfo {
  tower: TowerData;
  screenX: number;
  screenY: number;
}
/** Hover card for a street-level resident avatar. */
export interface HoveredResidentInfo {
  resident: ResidentAvatar;
  screenX: number;
  screenY: number;
}

/** Hover card for clickable flying objects (founder blimp, sponsor aircraft). */
export interface HoveredPerkInfo {
  title: string;
  badge: string;
  subtitle: string;
  /** Where a click goes, shown as the call to action. */
  hint: string;
  screenX: number;
  screenY: number;
}

export interface GameHUDState {
  selectedTower: TowerData | null;
  hoveredTower: HoveredTowerInfo | null;
  timeMode: TimeOfDayMode;
  timeOfDay: number; // 0..1 (0.25 = sunrise, 0.5 = noon, 0.75 = sunset, 0.0/1.0 = midnight)
  activeDistrictFilter: string | null;
  fpsEstimate: number;
}
