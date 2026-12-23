import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type {
  CityTheme,
  MaterialLook,
  ThemeMaterialName,
  WindowTextureLook,
} from "@/game/themes/CityTheme";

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
function createWindowTextures(
  resources: ResourceManager,
  t: WindowTextureLook
): {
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
    cCtx.fillStyle = t.frame;
    cCtx.fillRect(0, 0, width, height);

    eCtx.fillStyle = t.emissiveBlack;
    eCtx.fillRect(0, 0, width, height);

    const cols = 6;
    const rows = 16;
    const cellW = width / cols;
    const cellH = height / rows;
    const padX = 5;
    const padY = 6;

    for (let r = 0; r < rows; r += 1) {
      // Horizontal floor spandrel band
      cCtx.fillStyle = t.spandrel;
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
        cCtx.fillStyle = isLit ? t.litGlass : t.unlitGlass;
        cCtx.fillRect(x, y, w, h);

        // Sky reflection streak across top of pane
        cCtx.fillStyle = t.skyStreak;
        cCtx.fillRect(x, y, w, 3);

        if (isLit) {
          eCtx.fillStyle = isWarm ? t.emissiveWarm : t.emissiveCool;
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

/** Only the fields a theme actually sets, so three.js never sees `undefined`. */
function lookParams(look: MaterialLook) {
  const params: Record<string, unknown> = {};
  if (look.color !== undefined) params.color = look.color;
  if (look.roughness !== undefined) params.roughness = look.roughness;
  if (look.metalness !== undefined) params.metalness = look.metalness;
  if (look.emissive !== undefined) params.emissive = new THREE.Color(look.emissive);
  if (look.emissiveIntensity !== undefined) params.emissiveIntensity = look.emissiveIntensity;
  if (look.opacity !== undefined) params.opacity = look.opacity;
  return params;
}

export function createCityMaterials(
  resources: ResourceManager,
  theme: CityTheme = defaultTheme
): CityMaterialSet {
  const { map: windowMap, emissiveMap: windowEmissive } = createWindowTextures(
    resources,
    theme.materials.windowTexture
  );

  /** A standard material whose theme-driven values come from `theme.materials[name]`. */
  const std = (
    name: ThemeMaterialName,
    extra: THREE.MeshStandardMaterialParameters = {}
  ) =>
    resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        ...lookParams(theme.materials[name]),
        ...extra,
      })
    );

  const ground = std("ground");
  const road = std("road");
  const roadMarking = std("roadMarking", {
    // Pull paint toward the camera in depth so it never z-fights with the asphalt,
    // even far away where depth precision is lowest
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const sidewalk = std("sidewalk");
  const parkGrass = std("parkGrass");
  const plazaStone = std("plazaStone");
  const water = std("water");
  const fillerFacade = std("fillerFacade", { map: windowMap, emissiveMap: windowEmissive });
  const towerPodium = std("towerPodium");
  const towerFacade = std("towerFacade", { map: windowMap, emissiveMap: windowEmissive });
  const towerGlass = std("towerGlass", { map: windowMap, emissiveMap: windowEmissive });
  const towerCrown = std("towerCrown");
  const towerAccent = std("towerAccent");
  const towerDetail = std("towerDetail", { vertexColors: true });
  const towerDetailAccent = std("towerDetailAccent", { vertexColors: true });

  const towerDetailGlow = resources.trackMaterial(
    new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  );

  const treeTrunk = std("treeTrunk");
  const treeFoliage = std("treeFoliage", { vertexColors: true, flatShading: true });
  const poleMetal = std("poleMetal", { vertexColors: true });
  const lampBulb = std("lampBulb");
  const vehicleBody = std("vehicleBody");
  const vehicleHeadlight = std("vehicleHeadlight");
  const pedestrianBody = std("pedestrianBody", { vertexColors: true });
  const vehicleDetails = std("vehicleDetails", { vertexColors: true });
  const fountainStone = std("fountainStone", { vertexColors: true });
  const fountainSpray = std("fountainSpray", { transparent: true });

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
