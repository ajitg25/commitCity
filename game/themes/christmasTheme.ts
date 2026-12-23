import type { CityTheme } from "./CityTheme";
import { defaultTheme } from "./defaultTheme";

/**
 * Winter look: colder sky and fog, snowy ground and parks, warmer streetlights.
 * Built on defaultTheme so anything not listed here stays exactly as in the normal city.
 * Skin tones are not part of a theme and never change.
 */
export const christmasTheme: CityTheme = {
  ...defaultTheme,
  name: "christmas",
  materials: {
    ...defaultTheme.materials,
    ground: { ...defaultTheme.materials.ground, color: "#e8eff6", roughness: 0.9 },
    parkGrass: { ...defaultTheme.materials.parkGrass, color: "#f1f6fb", roughness: 0.88 },
    plazaStone: { ...defaultTheme.materials.plazaStone, color: "#dbe4ee" },
    // Brighter, warmer bulbs than the normal city's pale amber
    lampBulb: {
      ...defaultTheme.materials.lampBulb,
      color: "#ffe2a8",
      emissive: "#ff9d2e",
      emissiveIntensity: 0.35,
    },
  },
  lighting: {
    ...defaultTheme.lighting,
    dayTop: "#5d84b8",
    dayHorizon: "#e6eef7",
    sunsetTop: "#3b3f7a",
    sunsetHorizon: "#f0a58c",
    nightTop: "#050b1a",
    nightHorizon: "#16233a",
    daySun: "#f3f7ff",
    nightMoon: "#a9c4f2",
    dayWater: "#3d6f86",
    nightWater: "#0b1a2e",
    hemisphere: { sky: "#cfe0f5", ground: "#475569", intensity: 0.78 },
    sun: { color: "#f3f7ff", intensity: 1.9 },
    fog: { color: "#e6eef7", density: 0.00135, nightDensity: 0.00175, dayDensity: 0.00115 },
    emissive: {
      ...defaultTheme.lighting.emissive,
      lampBulb: { day: 0.3, night: 3.2 },
    },
  },
  environment: {
    ...defaultTheme.environment,
    skyTop: "#7ea3d1",
    skyHorizon: "#e6eef7",
    grassApron: { ...defaultTheme.environment.grassApron, color: "#eef3f9" },
    seawall: { ...defaultTheme.environment.seawall, color: "#b4c0cf" },
    hillColors: ["#e4ecf5", "#d5e0ee", "#c9d8e8", "#eaf0f7"],
  },
  features: { santaHats: true, snowCaps: true, fallingSnow: true, treeSnow: true, treeLights: true, plazaTree: true, stringLights: true, santaSleigh: true },
};
