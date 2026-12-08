import * as THREE from "three";
import { createCrownModel } from "@/game/assets/crownModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TowerData } from "@/types/developer";

export interface TopTenMarkerEntry {
  tower: TowerData;
  group: THREE.Group;
  liftOffset: number;
  baseScale: number;
  currentSummitY: number;
}

/**
 * Returns the exact world-space summit coordinate of a tower (above its roof crown and spire)
 * matching TowerRenderer's instanced geometry transforms.
 */
export function getTowerSummitPosition(
  tower: TowerData,
  growth = 1
): { x: number; y: number; z: number } {
  const baseY = 0.34;
  const h = Math.max(2.2, tower.sceneHeight * growth);
  const offsetX =
    tower.styleVariant === 1 ? 0.35 : tower.styleVariant === 2 ? -0.35 : 0;
  const offsetZ = -offsetX * 0.6;
  const crownH = tower.tier >= 4 ? 1.25 : 0.65;
  const spireH =
    tower.tier >= 3
      ? (tower.tier === 5 ? 7.8 : tower.tier === 4 ? 5.2 : 2.8) * growth
      : 0;

  return {
    x: tower.worldX + offsetX,
    y: baseY + h + crownH + spireH,
    z: tower.worldZ + offsetZ,
  };
}

interface CrownPalette {
  metalColor: string;
  metalEmissive: string;
  gemColor: string;
  gemEmissive: string;
  scale: number;
  liftOffset: number;
}

const PODIUM_CROWN_PALETTES: Record<1 | 2 | 3, CrownPalette> = {
  1: {
    metalColor: "#fbbf24",
    metalEmissive: "#f59e0b",
    gemColor: "#e0f2fe",
    gemEmissive: "#38bdf8",
    scale: 1.06,
    liftOffset: 2.5,
  },
  2: {
    metalColor: "#e2e8f0",
    metalEmissive: "#94a3b8",
    gemColor: "#bae6fd",
    gemEmissive: "#3b82f6",
    scale: 0.94,
    liftOffset: 2.25,
  },
  3: {
    metalColor: "#d97736",
    metalEmissive: "#b45309",
    gemColor: "#fef08a",
    gemEmissive: "#f59e0b",
    scale: 0.86,
    liftOffset: 2.1,
  },
};

/**
 * Builds the 3D Gold (#1), Silver (#2), and Bronze (#3) Royal Crowns
 * plus luminous summit beacons (#4-#10) for the dynamic Top 10 towers.
 */
export function buildTopTenMarkers(
  towers: TowerData[],
  resources: ResourceManager
): TopTenMarkerEntry[] {
  const topTen = towers
    .filter((t) => t.isTopTen)
    .sort((a, b) => a.cityRank - b.cityRank);

  if (topTen.length === 0) return [];

  const models = {
    crown1: createCrownModel("crown1"),
    crown2: createCrownModel("crown2"),
    crown3: createCrownModel("crown3"),
    beacon: createCrownModel("beacon"),
  };
  for (const model of Object.values(models)) {
    for (const geometry of [model.metal, model.gem, model.velvet]) {
      if (geometry) resources.trackGeometry(geometry);
    }
  }

  const velvetMat = resources.trackMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 })
  );

  const beaconMat = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      color: "#38bdf8",
      emissive: new THREE.Color("#0284c7"),
      emissiveIntensity: 0.85,
      metalness: 0.65,
      roughness: 0.22,
    })
  );

  const entries: TopTenMarkerEntry[] = [];

  for (const tower of topTen) {
    const group = new THREE.Group();
    group.name = `TopTenMarker-Rank${tower.cityRank}`;

    if (tower.cityRank === 1 || tower.cityRank === 2 || tower.cityRank === 3) {
      const palette = PODIUM_CROWN_PALETTES[tower.cityRank];
      const metalMat = resources.trackMaterial(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          color: palette.metalColor,
          emissive: new THREE.Color(palette.metalEmissive),
          emissiveIntensity: 0.88,
          metalness: 0.78,
          roughness: 0.2,
        })
      );
      const gemMat = resources.trackMaterial(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          color: palette.gemColor,
          emissive: new THREE.Color(palette.gemEmissive),
          emissiveIntensity: 1.08,
          metalness: 0.25,
          roughness: 0.15,
        })
      );

      const model = models[`crown${tower.cityRank}` as "crown1" | "crown2" | "crown3"];
      for (const [geometry, material] of [
        [model.metal, metalMat],
        [model.gem, gemMat],
        [model.velvet, velvetMat],
      ] as const) {
        if (geometry) group.add(new THREE.Mesh(geometry, material));
      }

      entries.push({
        tower,
        group,
        liftOffset: palette.liftOffset,
        baseScale: palette.scale,
        currentSummitY: 0,
      });
    } else {
      for (const geometry of [models.beacon.metal, models.beacon.gem]) {
        if (geometry) group.add(new THREE.Mesh(geometry, beaconMat));
      }

      entries.push({
        tower,
        group,
        liftOffset: 1.75,
        baseScale: 1,
        currentSummitY: 0,
      });
    }
  }

  return entries;
}
