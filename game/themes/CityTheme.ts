/** Surface values for one MeshStandardMaterial. Unset fields keep the material's own default. */
export interface MaterialLook {
  color?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
}

export type ThemeName = "default" | "christmas";

export interface DayNight {
  day: number;
  night: number;
}

export interface WindowTextureLook {
  frame: string;
  spandrel: string;
  litGlass: string;
  unlitGlass: string;
  skyStreak: string;
  emissiveBlack: string;
  emissiveWarm: string;
  emissiveCool: string;
}

export type ThemeMaterialName =
  | "ground" | "road" | "roadMarking" | "sidewalk" | "parkGrass" | "plazaStone" | "water"
  | "fillerFacade" | "towerPodium" | "towerFacade" | "towerGlass" | "towerCrown" | "towerAccent"
  | "towerDetail" | "towerDetailAccent" | "treeTrunk" | "treeFoliage" | "poleMetal" | "lampBulb"
  | "vehicleBody" | "vehicleHeadlight" | "pedestrianBody" | "vehicleDetails" | "fountainStone"
  | "fountainSpray";

export type ThemeEmissiveName =
  | "towerFacade" | "fillerFacade" | "lampBulb" | "towerAccent" | "towerDetailAccent"
  | "towerDetailGlow" | "vehicleHeadlight";

export interface LightingLook {
  dayTop: string;
  dayHorizon: string;
  sunsetTop: string;
  sunsetHorizon: string;
  nightTop: string;
  nightHorizon: string;
  daySun: string;
  sunsetSun: string;
  nightMoon: string;
  dayWater: string;
  sunsetWater: string;
  nightWater: string;
  cloudBase: string;
  ambient: { color: string; intensity: number };
  hemisphere: { sky: string; ground: string; intensity: number };
  sun: { color: string; intensity: number };
  fog: { color: string; density: number; nightDensity: number; dayDensity: number };
  sunIntensity: DayNight;
  hemiIntensity: DayNight;
  ambientIntensity: DayNight;
  cloudEmissive: DayNight;
  emissive: Record<ThemeEmissiveName, DayNight>;
}

export interface EnvironmentLook {
  skyTop: string;
  skyHorizon: string;
  star: string;
  ocean: MaterialLook;
  seawall: MaterialLook;
  grassApron: MaterialLook;
  hill: MaterialLook;
  hillColors: string[];
  cloud: MaterialLook;
}

/** Skin tones are deliberately not part of a theme: they never change. */
export interface PedestrianLook {
  shirt: string[];
  pants: string[];
  hair: string[];
}

export interface ThemeFeatures {
  /** Build the instanced Santa hat part on pedestrians. */
  santaHats: boolean;
  /** Build instanced snow caps on filler roofs and towers. */
  snowCaps: boolean;
  /** Build the falling snow that follows the camera. */
  fallingSnow: boolean;
  /** Build instanced snow on the foliage of every tree. */
  treeSnow: boolean;
  /** Build small coloured instanced lights on the pine trees. */
  treeLights: boolean;
  /** Build the one large decorated tree in the public square. */
  plazaTree: boolean;
  /** Build sagging instanced string lights between neighbouring streetlights. */
  stringLights: boolean;
  /** Santa's sleigh flies the city route instead of the helicopter. */
  santaSleigh: boolean;
}

/** Christmas lights: palette and how bright they are by day and at night. Used only when a light feature is on. */
export interface FestiveLook {
  palette: string[];
  lightDay: number;
  lightNight: number;
  starDay: number;
  starNight: number;
  /** Strength of the halo around each light. */
  glowDay: number;
  glowNight: number;
}

export interface CityTheme {
  name: ThemeName;
  materials: Record<ThemeMaterialName, MaterialLook> & { windowTexture: WindowTextureLook };
  lighting: LightingLook;
  environment: EnvironmentLook;
  pedestrian: PedestrianLook;
  features: ThemeFeatures;
  festive: FestiveLook;
}
