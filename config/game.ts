import type { TimeOfDayMode } from "@/types/game";

export const GAME_CONFIG = {
  editionYear: 2026,
  defaultCityId: "bengaluru",
  initialTimeMode: "day" as TimeOfDayMode,
  initialTimeOfDay: 0.45, // Warm late-morning / early-afternoon daylight
  dayCycleDurationSeconds: 120,
  camera: {
    fov: 45,
    near: 1,
    far: 1800,
    minDistance: 22,
    maxDistance: 360,
    defaultOffset: { x: 115, y: 92, z: 125 },
    focusOffset: { x: 26, y: 24, z: 28 },
    panSpeed: 1.1,
    zoomSpeed: 1.0,
    dampingFactor: 0.08,
  },
  traffic: {
    vehicleCount: 28,
    pedestrianCount: 44,
  },
} as const;
