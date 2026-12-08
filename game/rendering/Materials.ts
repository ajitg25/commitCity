import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";

export interface CityMaterialSet {
  ground: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  roadMarking: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  parkGrass: THREE.MeshStandardMaterial;
  plazaStone: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  fillerFacade: THREE.MeshStandardMaterial;
  towerPodium: THREE.MeshStandardMaterial;
  towerFacade: THREE.MeshStandardMaterial;
  towerGlass: THREE.MeshStandardMaterial;
  towerCrown: THREE.MeshStandardMaterial;
  towerAccent: THREE.MeshStandardMaterial;
  /** Blender-authored tower parts: fixed vertex colours, tinted accents, unlit glow. */
  towerDetail: THREE.MeshStandardMaterial;
  towerDetailAccent: THREE.MeshStandardMaterial;
  towerDetailGlow: THREE.MeshBasicMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeFoliage: THREE.MeshStandardMaterial;
  poleMetal: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  vehicleBody: THREE.MeshStandardMaterial;
  vehicleHeadlight: THREE.MeshStandardMaterial;
  pedestrianBody: THREE.MeshStandardMaterial;
  vehicleDetails: THREE.MeshStandardMaterial;
  fountainStone: THREE.MeshStandardMaterial;
  fountainSpray: THREE.MeshStandardMaterial;
}

/**
 * Generates a crisp architectural curtain-wall & window facade texture with
 * floor spandrel bands, vertical mullions, and warm/cool emissive night lighting.
 */
function createWindowTextures(resources: ResourceManager): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const width = 256;
  const height = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext("2d");

  const emissiveCanvas = document.createElement("canvas");
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const eCtx = emissiveCanvas.getContext("2d");

  if (cCtx && eCtx) {
    // Clean architectural concrete / mullion frame (light neutral so instanceColor tints cleanly)
    cCtx.fillStyle = "#e2e8f0";
    cCtx.fillRect(0, 0, width, height);

    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, width, height);

    const cols = 6;
    const rows = 16;
    const cellW = width / cols;
    const cellH = height / rows;
    const padX = 5;
    const padY = 6;

    for (let r = 0; r < rows; r += 1) {
      // Horizontal floor spandrel band
      cCtx.fillStyle = "rgba(15, 23, 42, 0.16)";
      cCtx.fillRect(0, r * cellH, width, 3);

      for (let c = 0; c < cols; c += 1) {
        const x = c * cellW + padX;
        const y = r * cellH + padY;
        const w = cellW - padX * 2;
        const h = cellH - padY * 1.7;

        const hash = (r * 37 + c * 19 + r * c) % 13;
        const isLit = hash !== 2 && hash !== 7 && hash !== 11;
        const isWarm = hash < 8;

        // Subtle glass gradient feel
        cCtx.fillStyle = isLit ? "#93c5fd" : "#1e293b";
        cCtx.fillRect(x, y, w, h);

        // Sky reflection streak across top of pane
        cCtx.fillStyle = "rgba(255, 255, 255, 0.24)";
        cCtx.fillRect(x, y, w, 3);

        if (isLit) {
          eCtx.fillStyle = isWarm ? "#fde68a" : "#bae6fd";
          eCtx.fillRect(x, y, w, h);
        }
      }
    }
  }

  const map = resources.trackTexture(new THREE.CanvasTexture(colorCanvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = resources.trackTexture(new THREE.CanvasTexture(emissiveCanvas));
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

export function createCityMaterials(resources: ResourceManager): CityMaterialSet {
  const { map: windowMap, emissiveMap: windowEmissive } = createWindowTextures(resources);

  const ground = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#4d8b55",
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const road = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.85,
      metalness: 0.06,
    })
  );

  const roadMarking = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      roughness: 0.68,
      metalness: 0.05,
      // Pull paint toward the camera in depth so it never z-fights with the asphalt,
      // even far away where depth precision is lowest
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const sidewalk = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.84,
      metalness: 0.05,
    })
  );

  const parkGrass = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#4ea864",
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const plazaStone = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.72,
      metalness: 0.1,
    })
  );

  const water = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      roughness: 0.18,
      metalness: 0.4,
      emissive: new THREE.Color("#0284c7"),
      emissiveIntensity: 0.25,
    })
  );

  const fillerFacade = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: windowMap,
      emissive: new THREE.Color("#fde68a"),
      emissiveMap: windowEmissive,
      emissiveIntensity: 0.12,
      roughness: 0.75,
      metalness: 0.12,
    })
  );

  const towerPodium = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.6,
      metalness: 0.2,
    })
  );

  const towerFacade = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: windowMap,
      emissive: new THREE.Color("#fef08a"),
      emissiveMap: windowEmissive,
      emissiveIntensity: 0.2,
      roughness: 0.45,
      metalness: 0.32,
    })
  );

  const towerGlass = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: windowMap,
      emissive: new THREE.Color("#bae6fd"),
      emissiveMap: windowEmissive,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.54,
    })
  );

  const towerCrown = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.38,
      metalness: 0.42,
    })
  );

  const towerAccent = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.45,
    })
  );

  const towerDetail = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.22,
    })
  );

  const towerDetailAccent = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.4,
    })
  );

  const towerDetailGlow = resources.trackMaterial(
    new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  );

  const treeTrunk = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#784c2a",
      roughness: 0.9,
    })
  );

  const treeFoliage = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.8,
      metalness: 0.02,
      flatShading: true,
    })
  );

  const poleMetal = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.5,
      metalness: 0.3,
    })
  );

  const lampBulb = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#fef3c7",
      emissive: new THREE.Color("#fbbf24"),
      emissiveIntensity: 0.25,
      roughness: 0.25,
    })
  );

  const vehicleBody = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.38,
      metalness: 0.35,
    })
  );

  const vehicleHeadlight = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#fef9c3",
      emissive: new THREE.Color("#fef08a"),
      emissiveIntensity: 0.5,
      roughness: 0.2,
    })
  );

  const pedestrianBody = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.05,
    })
  );

  const vehicleDetails = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.5,
      metalness: 0.2,
    })
  );

  const fountainStone = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const fountainSpray = resources.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: "#e0f2fe",
      roughness: 0.15,
      metalness: 0.1,
      emissive: new THREE.Color("#7dd3fc"),
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );

  return {
    ground,
    road,
    roadMarking,
    sidewalk,
    parkGrass,
    plazaStone,
    water,
    fillerFacade,
    towerPodium,
    towerFacade,
    towerGlass,
    towerCrown,
    towerAccent,
    towerDetail,
    towerDetailAccent,
    towerDetailGlow,
    treeTrunk,
    treeFoliage,
    poleMetal,
    lampBulb,
    vehicleBody,
    vehicleHeadlight,
    pedestrianBody,
    vehicleDetails,
    fountainStone,
    fountainSpray,
  };
}
