import type { CityTheme } from "./CityTheme";

/** The normal city. Every value mirrors tests/fixtures/defaultLook.json (skin tones live in Pedestrian.ts). */
export const defaultTheme: CityTheme = {
  name: "default",
  materials: {
    windowTexture: {
      frame: "#e2e8f0",
      spandrel: "rgba(15, 23, 42, 0.16)",
      litGlass: "#93c5fd",
      unlitGlass: "#1e293b",
      skyStreak: "rgba(255, 255, 255, 0.24)",
      emissiveBlack: "#000000",
      emissiveWarm: "#fde68a",
      emissiveCool: "#bae6fd",
    },
    ground: {
      color: "#4d8b55",
      roughness: 0.95,
      metalness: 0.02,
    },
    road: {
      color: "#1e293b",
      roughness: 0.85,
      metalness: 0.06,
    },
    roadMarking: {
      color: "#f1f5f9",
      roughness: 0.68,
      metalness: 0.05,
    },
    sidewalk: {
      color: "#ffffff",
      roughness: 0.84,
      metalness: 0.05,
    },
    parkGrass: {
      color: "#4ea864",
      roughness: 0.9,
      metalness: 0.0,
    },
    plazaStone: {
      color: "#cbd5e1",
      roughness: 0.72,
      metalness: 0.1,
    },
    water: {
      color: "#38bdf8",
      roughness: 0.18,
      metalness: 0.4,
      emissive: "#0284c7",
      emissiveIntensity: 0.25,
    },
    fillerFacade: {
      color: "#ffffff",
      emissive: "#fde68a",
      emissiveIntensity: 0.12,
      roughness: 0.75,
      metalness: 0.12,
    },
    towerPodium: {
      color: "#ffffff",
      roughness: 0.6,
      metalness: 0.2,
    },
    towerFacade: {
      color: "#ffffff",
      emissive: "#fef08a",
      emissiveIntensity: 0.2,
      roughness: 0.45,
      metalness: 0.32,
    },
    towerGlass: {
      color: "#ffffff",
      emissive: "#bae6fd",
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.54,
    },
    towerCrown: {
      color: "#ffffff",
      roughness: 0.38,
      metalness: 0.42,
    },
    towerAccent: {
      color: "#ffffff",
      emissive: "#ffffff",
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.45,
    },
    towerDetail: {
      roughness: 0.55,
      metalness: 0.22,
    },
    towerDetailAccent: {
      emissive: "#ffffff",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.4,
    },
    treeTrunk: {
      color: "#784c2a",
      roughness: 0.9,
    },
    treeFoliage: {
      color: "#ffffff",
      roughness: 0.8,
      metalness: 0.02,
    },
    poleMetal: {
      color: "#ffffff",
      roughness: 0.5,
      metalness: 0.3,
    },
    lampBulb: {
      color: "#fef3c7",
      emissive: "#fbbf24",
      emissiveIntensity: 0.25,
      roughness: 0.25,
    },
    vehicleBody: {
      color: "#ffffff",
      roughness: 0.38,
      metalness: 0.35,
    },
    vehicleHeadlight: {
      color: "#fef9c3",
      emissive: "#fef08a",
      emissiveIntensity: 0.5,
      roughness: 0.2,
    },
    pedestrianBody: {
      color: "#ffffff",
      roughness: 0.68,
      metalness: 0.05,
    },
    vehicleDetails: {
      color: "#ffffff",
      roughness: 0.5,
      metalness: 0.2,
    },
    fountainStone: {
      color: "#ffffff",
      roughness: 0.72,
      metalness: 0.08,
    },
    fountainSpray: {
      color: "#e0f2fe",
      roughness: 0.15,
      metalness: 0.1,
      emissive: "#7dd3fc",
      emissiveIntensity: 0.35,
      opacity: 0.85,
    },
  },
  lighting: {
    dayTop: "#2563eb",
    dayHorizon: "#dbeafe",
    sunsetTop: "#312e81",
    sunsetHorizon: "#fb923c",
    nightTop: "#030712",
    nightHorizon: "#0f172a",
    daySun: "#fffbeb",
    sunsetSun: "#fb923c",
    nightMoon: "#93c5fd",
    dayWater: "#0e7490",
    sunsetWater: "#1e3a5f",
    nightWater: "#08162b",
    cloudBase: "#ffffff",
    ambient: {
      color: "#ffffff",
      intensity: 0.45,
    },
    hemisphere: {
      sky: "#bae6fd",
      ground: "#334155",
      intensity: 0.78,
    },
    sun: {
      color: "#fffbeb",
      intensity: 1.9,
    },
    fog: {
      color: "#dbeafe",
      density: 0.00115,
      nightDensity: 0.00145,
      dayDensity: 0.00095,
    },
    sunIntensity: {
      night: 0.5,
      day: 1.95,
    },
    hemiIntensity: {
      night: 0.36,
      day: 0.82,
    },
    ambientIntensity: {
      night: 0.28,
      day: 0.45,
    },
    cloudEmissive: {
      night: 0.02,
      day: 0.3,
    },
    emissive: {
      towerFacade: {
        day: 0.18,
        night: 1.25,
      },
      fillerFacade: {
        day: 0.08,
        night: 0.9,
      },
      lampBulb: {
        day: 0.2,
        night: 2.5,
      },
      towerAccent: {
        day: 0.5,
        night: 1.6,
      },
      towerDetailAccent: {
        day: 0.25,
        night: 1.1,
      },
      towerDetailGlow: {
        day: 0.7,
        night: 1.5,
      },
      vehicleHeadlight: {
        day: 0.4,
        night: 2.4,
      },
    },
  },
  environment: {
    skyTop: "#38bdf8",
    skyHorizon: "#e0f2fe",
    star: "#f8fafc",
    ocean: {
      color: "#0e7490",
      roughness: 0.22,
      metalness: 0.45,
    },
    seawall: {
      color: "#94a3b8",
      roughness: 0.82,
      metalness: 0.08,
    },
    grassApron: {
      color: "#4d8b55",
      roughness: 0.92,
    },
    hill: {
      color: "#ffffff",
      roughness: 0.9,
    },
    hillColors: ["#3f7d58", "#4d8b55", "#3b6e5c", "#528c63"],
    cloud: {
      color: "#ffffff",
      emissive: "#ffffff",
      emissiveIntensity: 0.3,
      roughness: 1,
      metalness: 0,
    },
  },
  pedestrian: {
    shirt: ["#f8fafc", "#fde047", "#60a5fa", "#f472b6", "#4ade80", "#fb923c", "#a78bfa", "#ef4444", "#14b8a6", "#64748b"],
    pants: ["#1e293b", "#334155", "#1e3a8a", "#44403c", "#78716c", "#3f3f46"],
    hair: ["#1f1a17", "#3b2a20", "#6b4423", "#a9743a", "#d9b86c", "#8a8a8a", "#9b2c2c"],
  },
  festive: {
    palette: ["#ff3b30", "#ffcc33", "#3aa0ff", "#35d07f", "#ff6bd6"],
    lightDay: 0.55,
    lightNight: 1.45,
    starDay: 0.5,
    starNight: 2.2,
    glowDay: 0.12,
    glowNight: 1,
  },
  features: { santaHats: false, snowCaps: false, fallingSnow: false, treeSnow: false, treeLights: false, plazaTree: false, stringLights: false, santaSleigh: false },
};
