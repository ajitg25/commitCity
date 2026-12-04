import type { DistrictType } from "@/types/city";

export interface DistrictStyleSpec {
  type: DistrictType;
  label: string;
  code: string;
  groundTint: string;
  accentColor: string;
  parkProbability: number;
  fillerHeightRange: [number, number];
  palette: readonly string[];
  description: string;
}

export const DISTRICT_SPECS: Record<DistrictType, DistrictStyleSpec> = {
  downtown: {
    type: "downtown",
    label: "Downtown Core",
    code: "DOWNTOWN",
    groundTint: "#64748b",
    accentColor: "#38bdf8",
    parkProbability: 0.1,
    fillerHeightRange: [5, 11],
    palette: ["#475569", "#64748b", "#3b82f6", "#0284c7", "#1e293b"],
    description: "High-density business avenues with crisp steel and glass facades.",
  },
  innovation: {
    type: "innovation",
    label: "Innovation District",
    code: "INNOVATION",
    groundTint: "#4b5e6b",
    accentColor: "#34d399",
    parkProbability: 0.18,
    fillerHeightRange: [4.5, 9],
    palette: ["#0f766e", "#14b8a6", "#2563eb", "#0891b2", "#334155"],
    description: "Campus-style engineering blocks with greenery and studio towers.",
  },
  residential: {
    type: "residential",
    label: "Residential Quarter",
    code: "RESIDENTIAL",
    groundTint: "#5a725c",
    accentColor: "#fbbf24",
    parkProbability: 0.28,
    fillerHeightRange: [3.5, 6.5],
    palette: ["#e07a5f", "#f2cc8f", "#81b29a", "#f4a261", "#d97706"],
    description: "Warm-toned neighborhood blocks woven around leafy parks.",
  },
  skyline: {
    type: "skyline",
    label: "Skyline Promenade",
    code: "SKYLINE",
    groundTint: "#525870",
    accentColor: "#a855f7",
    parkProbability: 0.14,
    fillerHeightRange: [6, 12],
    palette: ["#4f46e5", "#7c3aed", "#2563eb", "#db2777", "#312e81"],
    description: "Architectural showcase blocks framing dramatic spires and plazas.",
  },
};
