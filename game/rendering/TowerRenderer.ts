import * as THREE from "three";
import { createHutModel, HUT_MODEL_HEIGHT, HUT_PLOT_RATIO } from "@/game/assets/hutModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { TowerData } from "@/types/developer";
import {
  buildTopTenMarkers,
  getTowerSummitPosition,
  type TopTenMarkerEntry,
} from "./CrownMarker";
import type { CityMaterialSet } from "./Materials";

/** Developers with no public commits yet get a small plain house instead of a building. */
export function isHutTower(tower: TowerData): boolean {
  return tower.developer.publicCommits === 0;
}

function hutScale(tower: TowerData): number {
  return Math.min(tower.width, tower.depth) * HUT_PLOT_RATIO;
}

/** Rendered height of a tower, used for hover/selection outlines. */
function visualHeight(tower: TowerData): number {
  return isHutTower(tower) ? HUT_MODEL_HEIGHT * hutScale(tower) : tower.sceneHeight;
}

interface SpireEntry {
  towerIndex: number;
  spireHeight: number;
  offsetX: number;
  offsetZ: number;
}

/**
 * High-performance InstancedMesh renderer for developer towers.
 * Splits towers by architectural silhouette:
 * - Tiers 1-2: Boxy lofts & studios with stepped roofs / terraces
 * - Tiers 3-5: Tapered / chamfered octagonal glass towers, glowing sky-deck halos, and spires
 * Every instance maps back to its exact `TowerData` for zero-lag raycasting.
 */
export class TowerRenderer {
  readonly group = new THREE.Group();
  private towers: TowerData[];

  private podiumMesh!: THREE.InstancedMesh;
  private boxBodyMesh: THREE.InstancedMesh | null = null;
  private octBodyMesh: THREE.InstancedMesh | null = null;
  private upperMesh!: THREE.InstancedMesh;
  private crownMesh!: THREE.InstancedMesh;
  private haloMesh: THREE.InstancedMesh | null = null;
  private spireMesh: THREE.InstancedMesh | null = null;
  private hutMesh: THREE.InstancedMesh | null = null;
  private hutGlowMesh: THREE.InstancedMesh | null = null;
  private hutIndices: number[] = [];

  private boxIndices: number[] = [];
  private octIndices: number[] = [];
  private haloIndices: number[] = [];
  private spireEntries: SpireEntry[] = [];
  private topTenMarkers: TopTenMarkerEntry[] = [];

  private pickableMeshes: THREE.Object3D[] = [];
  private hoverOutline: THREE.Mesh;
  private selectOutline: THREE.Mesh;
  private selectRing: THREE.Mesh;

  private constructionProgress = 0.55;
  private constructionDone = false;
  private dummy = new THREE.Object3D();

  constructor(
    towers: TowerData[],
    materials: CityMaterialSet,
    resources: ResourceManager
  ) {
    this.towers = towers;
    this.group.name = "DeveloperTowers";

    const boxGeo = resources.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
    const hoverMat = resources.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: "#38bdf8",
        wireframe: true,
        transparent: true,
        opacity: 0.78,
      })
    );
    this.hoverOutline = new THREE.Mesh(boxGeo, hoverMat);
    this.hoverOutline.visible = false;
    this.group.add(this.hoverOutline);

    const selectMat = resources.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: "#fbbf24",
        wireframe: true,
        transparent: true,
        opacity: 0.95,
      })
    );
    this.selectOutline = new THREE.Mesh(boxGeo, selectMat);
    this.selectOutline.visible = false;
    this.group.add(this.selectOutline);

    const ringGeo = resources.trackGeometry(new THREE.RingGeometry(0.64, 0.82, 28));
    const ringMat = resources.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: "#fbbf24",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.selectRing = new THREE.Mesh(ringGeo, ringMat);
    this.selectRing.rotation.x = -Math.PI / 2;
    this.selectRing.visible = false;
    this.group.add(this.selectRing);

    this.buildInstancedMeshes(materials, resources);
    this.topTenMarkers = buildTopTenMarkers(this.towers, resources);
    for (const marker of this.topTenMarkers) {
      this.group.add(marker.group);
    }
    this.applyInstanceTransforms(0.65);
  }

  private buildInstancedMeshes(
    materials: CityMaterialSet,
    resources: ResourceManager
  ): void {
    const count = this.towers.length;
    if (count === 0) return;

    const unitBox = resources.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
    const octPrism = resources.trackGeometry(
      new THREE.CylinderGeometry(0.54, 0.62, 1, 8)
    );
    const haloGeo = resources.trackGeometry(
      new THREE.CylinderGeometry(0.68, 0.68, 0.48, 8)
    );
    const spireGeo = resources.trackGeometry(
      new THREE.CylinderGeometry(0.08, 0.28, 1, 6)
    );

    this.podiumMesh = new THREE.InstancedMesh(unitBox, materials.towerPodium, count);
    this.upperMesh = new THREE.InstancedMesh(unitBox, materials.towerFacade, count);
    this.crownMesh = new THREE.InstancedMesh(unitBox, materials.towerCrown, count);

    this.podiumMesh.userData.resolveIndex = (id: number) => id;
    this.upperMesh.userData.resolveIndex = (id: number) => id;
    this.crownMesh.userData.resolveIndex = (id: number) => id;

    const color = new THREE.Color();
    const boxIds: number[] = [];
    const octIds: number[] = [];
    const haloIds: number[] = [];
    const spires: SpireEntry[] = [];

    const hutIds: number[] = [];
    this.towers.forEach((tower, i) => {
      if (isHutTower(tower)) {
        hutIds.push(i);
        return;
      }
      // Tiers 3-5 with styleVariant != 0 use sleek chamfered octagonal glass bodies
      const useOctagonal = tower.tier >= 3 && tower.styleVariant !== 0;
      if (useOctagonal) {
        octIds.push(i);
      } else {
        boxIds.push(i);
      }

      if (tower.tier >= 4) {
        haloIds.push(i);
      }

      if (tower.tier >= 3) {
        const spireH = tower.tier === 5 ? 7.8 : tower.tier === 4 ? 5.2 : 2.8;
        const offsetX = tower.styleVariant === 1 ? 0.35 : tower.styleVariant === 2 ? -0.35 : 0;
        const offsetZ = -offsetX * 0.6;
        spires.push({
          towerIndex: i,
          spireHeight: spireH,
          offsetX,
          offsetZ,
        });
      }

      color.set(tower.secondaryColor);
      this.podiumMesh.setColorAt(i, color);

      color.set(tower.primaryColor).lerp(new THREE.Color("#f8fafc"), 0.14);
      this.upperMesh.setColorAt(i, color);

      color.set(tower.accentColor);
      this.crownMesh.setColorAt(i, color);
    });

    this.hutIndices = hutIds;
    this.boxIndices = boxIds;
    this.octIndices = octIds;
    this.haloIndices = haloIds;
    this.spireEntries = spires;

    for (const mesh of [this.podiumMesh, this.upperMesh, this.crownMesh]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.group.add(mesh);
    }

    this.pickableMeshes = [this.podiumMesh, this.upperMesh, this.crownMesh];

    if (hutIds.length > 0) {
      const hutModel = createHutModel();
      resources.trackGeometry(hutModel.hut);
      resources.trackGeometry(hutModel.glow);
      this.hutMesh = new THREE.InstancedMesh(
        hutModel.hut,
        resources.trackMaterial(
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 })
        ),
        hutIds.length
      );
      this.hutMesh.castShadow = true;
      this.hutMesh.receiveShadow = true;
      this.hutMesh.userData.resolveIndex = (id: number) => this.hutIndices[id];
      this.group.add(this.hutMesh);
      this.pickableMeshes.push(this.hutMesh);

      // Windows, lantern and campfire stay bright so the hut looks lived-in at night
      this.hutGlowMesh = new THREE.InstancedMesh(
        hutModel.glow,
        resources.trackMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
        hutIds.length
      );
      this.hutGlowMesh.userData.resolveIndex = (id: number) => this.hutIndices[id];
      this.group.add(this.hutGlowMesh);
    }

    if (boxIds.length > 0) {
      this.boxBodyMesh = new THREE.InstancedMesh(
        unitBox,
        materials.towerFacade,
        boxIds.length
      );
      this.boxBodyMesh.castShadow = true;
      this.boxBodyMesh.receiveShadow = true;
      this.boxBodyMesh.userData.resolveIndex = (id: number) => this.boxIndices[id];
      boxIds.forEach((towerIdx, localIdx) => {
        color.set(this.towers[towerIdx].primaryColor);
        this.boxBodyMesh!.setColorAt(localIdx, color);
      });
      if (this.boxBodyMesh.instanceColor) {
        this.boxBodyMesh.instanceColor.needsUpdate = true;
      }
      this.group.add(this.boxBodyMesh);
      this.pickableMeshes.push(this.boxBodyMesh);
    }

    if (octIds.length > 0) {
      this.octBodyMesh = new THREE.InstancedMesh(
        octPrism,
        materials.towerGlass,
        octIds.length
      );
      this.octBodyMesh.castShadow = true;
      this.octBodyMesh.receiveShadow = true;
      this.octBodyMesh.userData.resolveIndex = (id: number) => this.octIndices[id];
      octIds.forEach((towerIdx, localIdx) => {
        color.set(this.towers[towerIdx].primaryColor);
        this.octBodyMesh!.setColorAt(localIdx, color);
      });
      if (this.octBodyMesh.instanceColor) {
        this.octBodyMesh.instanceColor.needsUpdate = true;
      }
      this.group.add(this.octBodyMesh);
      this.pickableMeshes.push(this.octBodyMesh);
    }

    if (haloIds.length > 0) {
      this.haloMesh = new THREE.InstancedMesh(
        haloGeo,
        materials.towerAccent,
        haloIds.length
      );
      haloIds.forEach((towerIdx, localIdx) => {
        color.set(this.towers[towerIdx].accentColor);
        this.haloMesh!.setColorAt(localIdx, color);
      });
      if (this.haloMesh.instanceColor) {
        this.haloMesh.instanceColor.needsUpdate = true;
      }
      this.group.add(this.haloMesh);
    }

    if (spires.length > 0) {
      this.spireMesh = new THREE.InstancedMesh(
        spireGeo,
        materials.towerAccent,
        spires.length
      );
      this.spireMesh.castShadow = true;
      spires.forEach((entry, sIdx) => {
        color.set(this.towers[entry.towerIndex].accentColor);
        this.spireMesh!.setColorAt(sIdx, color);
      });
      if (this.spireMesh.instanceColor) {
        this.spireMesh.instanceColor.needsUpdate = true;
      }
      this.group.add(this.spireMesh);
    }
  }

  private applyInstanceTransforms(growth: number): void {
    const baseY = 0.34;
    const dummy = this.dummy;

    const getBodyAndUpper = (tower: TowerData) => {
      const h = Math.max(2.2, tower.sceneHeight * growth);
      const podiumH = Math.min(3.4, Math.max(0.65, h * 0.13));
      const bodyRatio = tower.tier === 1 ? 0.72 : tower.tier === 2 ? 0.56 : 0.56;
      const bodyH = Math.max(0.9, (h - podiumH) * bodyRatio);
      const upperH = Math.max(0.55, h - podiumH - bodyH);
      return { h, podiumH, bodyH, upperH };
    };

    this.towers.forEach((tower, i) => {
      if (isHutTower(tower)) {
        // Hidden building pieces: zero scale keeps instance indices aligned with towers
        dummy.position.set(tower.worldX, baseY, tower.worldZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        this.podiumMesh.setMatrixAt(i, dummy.matrix);
        this.upperMesh.setMatrixAt(i, dummy.matrix);
        this.crownMesh.setMatrixAt(i, dummy.matrix);
        return;
      }
      const { h, podiumH, bodyH, upperH } = getBodyAndUpper(tower);
      const w = tower.width;
      const d = tower.depth;

      dummy.position.set(tower.worldX, baseY + podiumH / 2, tower.worldZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w * 1.05, podiumH, d * 1.05);
      dummy.updateMatrix();
      this.podiumMesh.setMatrixAt(i, dummy.matrix);

      const setbackFactor = tower.tier >= 4 ? 0.62 : tower.tier >= 2 ? 0.72 : 0.8;
      const offsetX = tower.styleVariant === 1 ? 0.35 : tower.styleVariant === 2 ? -0.35 : 0;
      const offsetZ = -offsetX * 0.6;
      const upperW = w * setbackFactor;
      const upperD = d * setbackFactor;

      dummy.position.set(
        tower.worldX + offsetX,
        baseY + podiumH + bodyH + upperH / 2,
        tower.worldZ + offsetZ
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(upperW, upperH, upperD);
      dummy.updateMatrix();
      this.upperMesh.setMatrixAt(i, dummy.matrix);

      const crownH = tower.tier >= 4 ? 1.25 : 0.65;
      dummy.position.set(
        tower.worldX + offsetX,
        baseY + h + crownH / 2,
        tower.worldZ + offsetZ
      );
      dummy.scale.set(upperW * 0.82, crownH, upperD * 0.82);
      dummy.updateMatrix();
      this.crownMesh.setMatrixAt(i, dummy.matrix);
    });

    if (this.hutMesh && this.hutGlowMesh) {
      this.hutIndices.forEach((towerIdx, localIdx) => {
        const tower = this.towers[towerIdx];
        const scale = hutScale(tower);
        // Door faces a grid direction picked from the tower's seed
        dummy.position.set(tower.worldX, baseY, tower.worldZ);
        dummy.rotation.set(0, (tower.appearanceSeed % 4) * (Math.PI / 2), 0);
        dummy.scale.set(scale, scale * Math.max(growth, 0.05), scale);
        dummy.updateMatrix();
        this.hutMesh!.setMatrixAt(localIdx, dummy.matrix);
        this.hutGlowMesh!.setMatrixAt(localIdx, dummy.matrix);
      });
      this.hutMesh.instanceMatrix.needsUpdate = true;
      this.hutGlowMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.boxBodyMesh) {
      this.boxIndices.forEach((towerIdx, localIdx) => {
        const tower = this.towers[towerIdx];
        const { podiumH, bodyH } = getBodyAndUpper(tower);
        dummy.position.set(tower.worldX, baseY + podiumH + bodyH / 2, tower.worldZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(tower.width * 0.9, bodyH, tower.depth * 0.9);
        dummy.updateMatrix();
        this.boxBodyMesh!.setMatrixAt(localIdx, dummy.matrix);
      });
      this.boxBodyMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.octBodyMesh) {
      this.octIndices.forEach((towerIdx, localIdx) => {
        const tower = this.towers[towerIdx];
        const { podiumH, bodyH } = getBodyAndUpper(tower);
        dummy.position.set(tower.worldX, baseY + podiumH + bodyH / 2, tower.worldZ);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(tower.width * 0.88, bodyH, tower.depth * 0.88);
        dummy.updateMatrix();
        this.octBodyMesh!.setMatrixAt(localIdx, dummy.matrix);
      });
      this.octBodyMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.haloMesh) {
      this.haloIndices.forEach((towerIdx, localIdx) => {
        const tower = this.towers[towerIdx];
        const { podiumH, bodyH } = getBodyAndUpper(tower);
        dummy.position.set(
          tower.worldX,
          baseY + podiumH + bodyH + 0.18,
          tower.worldZ
        );
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(tower.width * 0.72, 1, tower.depth * 0.72);
        dummy.updateMatrix();
        this.haloMesh!.setMatrixAt(localIdx, dummy.matrix);
      });
      this.haloMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.spireMesh) {
      this.spireEntries.forEach((entry, sIdx) => {
        const tower = this.towers[entry.towerIndex];
        const { h } = getBodyAndUpper(tower);
        const crownH = tower.tier >= 4 ? 1.25 : 0.65;
        const spireH = entry.spireHeight * growth;
        dummy.position.set(
          tower.worldX + entry.offsetX,
          baseY + h + crownH + spireH / 2,
          tower.worldZ + entry.offsetZ
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, spireH, 1);
        dummy.updateMatrix();
        this.spireMesh!.setMatrixAt(sIdx, dummy.matrix);
      });
      this.spireMesh.instanceMatrix.needsUpdate = true;
    }

    this.podiumMesh.instanceMatrix.needsUpdate = true;
    this.upperMesh.instanceMatrix.needsUpdate = true;
    this.crownMesh.instanceMatrix.needsUpdate = true;

    for (const marker of this.topTenMarkers) {
      const summit = getTowerSummitPosition(marker.tower, growth);
      marker.currentSummitY = summit.y + marker.liftOffset * growth;
      marker.group.position.set(summit.x, marker.currentSummitY, summit.z);
      marker.group.scale.setScalar(marker.baseScale * (0.65 + 0.35 * growth));
    }
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    if (!this.constructionDone) {
      this.constructionProgress = Math.min(
        1,
        this.constructionProgress + deltaSeconds * 1.5
      );
      const eased = 1 - Math.pow(1 - this.constructionProgress, 3);
      this.applyInstanceTransforms(eased);
      if (this.constructionProgress >= 1) {
        this.constructionDone = true;
      }
    }

    for (const marker of this.topTenMarkers) {
      const isPodium = marker.tower.cityRank <= 3;
      const speed = marker.tower.isCrownHolder ? 0.95 : isPodium ? 0.85 : 0.72;
      const bobAmp = marker.tower.isCrownHolder ? 0.42 : isPodium ? 0.34 : 0.24;
      marker.group.rotation.y = elapsedSeconds * speed;
      marker.group.position.y =
        marker.currentSummitY +
        Math.sin(elapsedSeconds * 2.4 + marker.tower.cityRank * 0.7) * bobAmp;
    }

    if (this.selectRing.visible) {
      const pulse = 1 + Math.sin(elapsedSeconds * 4.2) * 0.06;
      const baseScale = this.selectRing.userData.baseScale ?? 10;
      this.selectRing.scale.set(baseScale * pulse, baseScale * pulse, 1);
    }
  }

  getPickableMeshes(): THREE.Object3D[] {
    return this.pickableMeshes;
  }

  resolveTowerFromHit(hit: THREE.Intersection): TowerData | null {
    const resolver = hit.object.userData.resolveIndex as
      | ((id: number) => number | undefined)
      | undefined;
    if (!resolver || hit.instanceId === undefined) return null;
    const towerIndex = resolver(hit.instanceId);
    if (towerIndex === undefined || towerIndex < 0 || towerIndex >= this.towers.length) {
      return null;
    }
    return this.towers[towerIndex];
  }

  setHoveredTower(tower: TowerData | null): void {
    if (!tower) {
      this.hoverOutline.visible = false;
      return;
    }
    this.hoverOutline.visible = true;
    const height = visualHeight(tower);
    this.hoverOutline.position.set(tower.worldX, 0.34 + height / 2, tower.worldZ);
    this.hoverOutline.scale.set(tower.width + 0.9, height + 1.1, tower.depth + 0.9);
  }

  setSelectedTower(tower: TowerData | null): void {
    if (!tower) {
      this.selectOutline.visible = false;
      this.selectRing.visible = false;
      return;
    }
    this.selectOutline.visible = true;
    const height = visualHeight(tower);
    this.selectOutline.position.set(tower.worldX, 0.34 + height / 2, tower.worldZ);
    this.selectOutline.scale.set(tower.width + 1.1, height + 1.4, tower.depth + 1.1);

    const ringScale = Math.max(tower.width, tower.depth) * 1.12;
    this.selectRing.userData.baseScale = ringScale;
    this.selectRing.visible = true;
    this.selectRing.position.set(tower.worldX, 0.45, tower.worldZ);
    this.selectRing.scale.set(ringScale, ringScale, 1);
  }
}
