import * as THREE from "three";
import { GAME_CONFIG } from "@/config/game";
import { ResourceManager } from "@/game/core/ResourceManager";
import { FounderBlimp } from "@/game/entities/FounderBlimp";
import { CityHelicopter, type CityAircraft } from "@/game/entities/CityHelicopter";
import { SantaSleigh } from "@/game/entities/SantaSleigh";
import { PedestrianSystem } from "@/game/entities/Pedestrian";
import { VehicleSystem } from "@/game/entities/Vehicle";
import { createCityEnvironmentMeshes } from "@/game/rendering/InstancedBuildings";
import { createInstancedTrees } from "@/game/rendering/InstancedTrees";
import { createCityMaterials, type CityMaterialSet } from "@/game/rendering/Materials";
import { createPlazaTree } from "@/game/rendering/PlazaTree";
import { createStringLights } from "@/game/rendering/StringLights";
import { addFestiveGlow } from "@/game/rendering/festiveGlow";
import { FallingSnow } from "@/game/rendering/FallingSnow";
import { MAX_SNOW_FLAKES } from "@/game/rendering/snowfall";
import { TowerLabels } from "@/game/rendering/TowerLabels";
import { TowerRenderer } from "@/game/rendering/TowerRenderer";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { AircraftSound } from "@/game/systems/AudioSystem";
import type { CityTheme } from "@/game/themes/CityTheme";
import { WorldEnvironment } from "@/game/world/Environment";
import type { CityWorldData } from "@/types/game";

/**
 * Encapsulates all 3D scene groups, sky/water world environment, and dynamic simulation systems.
 */
export class World {
  readonly root = new THREE.Group();
  readonly resources = new ResourceManager();
  readonly materials: CityMaterialSet;
  readonly environment: WorldEnvironment;
  readonly towerRenderer: TowerRenderer;
  readonly towerLabels: TowerLabels;
  readonly vehicles: VehicleSystem;
  readonly pedestrians: PedestrianSystem;
  readonly founderBlimp: FounderBlimp;
  /** The helicopter, or Santa's sleigh in the Christmas theme. */
  readonly cityHelicopter: CityAircraft;
  readonly aircraftSound: AircraftSound;
  /** Only built when the theme turns falling snow on. */
  readonly fallingSnow: FallingSnow | null = null;

  constructor(worldData: CityWorldData, theme: CityTheme = defaultTheme) {
    this.root.name = `CityWorld:${worldData.config.id}`;
    this.materials = createCityMaterials(this.resources, theme);

    this.environment = new WorldEnvironment(
      worldData.worldSize,
      worldData.config.seed,
      this.resources,
      theme
    );
    this.root.add(this.environment.group);

    const envGroup = createCityEnvironmentMeshes(
      worldData,
      this.materials,
      this.resources,
      theme
    );
    this.root.add(envGroup);

    const treeGroup = createInstancedTrees(
      worldData.trees,
      this.materials,
      this.resources,
      theme
    );
    this.root.add(treeGroup);

    const plazaTree = createPlazaTree(worldData, this.materials, this.resources, theme);
    if (plazaTree) this.root.add(plazaTree);

    const stringLights = createStringLights(worldData, this.materials, this.resources, theme);
    if (stringLights) this.root.add(stringLights);
    addFestiveGlow(this.root, this.materials, this.resources);

    this.towerRenderer = new TowerRenderer(
      worldData.towers,
      this.materials,
      this.resources,
      theme
    );
    this.root.add(this.towerRenderer.group);

    this.towerLabels = new TowerLabels(worldData.towers, this.resources);
    this.root.add(this.towerLabels.group);

    this.vehicles = new VehicleSystem(
      worldData,
      GAME_CONFIG.traffic.vehicleCount,
      this.materials,
      this.resources
    );
    this.root.add(this.vehicles.group);

    this.pedestrians = new PedestrianSystem(
      worldData,
      GAME_CONFIG.traffic.pedestrianCount,
      this.materials,
      this.resources,
      theme
    );
    this.root.add(this.pedestrians.group);

    this.founderBlimp = new FounderBlimp(worldData, this.resources);
    this.root.add(this.founderBlimp.group);

    this.aircraftSound = theme.features.santaSleigh ? "bells" : "rotor";
    this.cityHelicopter = theme.features.santaSleigh
      ? new SantaSleigh(worldData, this.materials, this.resources)
      : new CityHelicopter(worldData, this.resources);
    this.root.add(this.cityHelicopter.group);

    if (theme.features.fallingSnow) {
      // Starts around the overview camera; Game keeps it centred on the camera from then on
      this.fallingSnow = new FallingSnow(this.resources, MAX_SNOW_FLAKES, { x: 0, y: 40, z: 0 });
      this.root.add(this.fallingSnow.points);
    }
  }

  /**
   * `view.focus` is where the camera is, so snow falls around it wherever it goes;
   * `view.reducedMotion` freezes the snow for visitors who ask for less movement.
   */
  update(
    deltaSeconds: number,
    elapsedSeconds: number,
    view: { focus: THREE.Vector3; reducedMotion: boolean } = {
      focus: new THREE.Vector3(0, 40, 0),
      reducedMotion: false,
    }
  ): void {
    this.environment.update(deltaSeconds);
    this.towerRenderer.update(deltaSeconds, elapsedSeconds);
    this.vehicles.update(deltaSeconds);
    this.pedestrians.update(deltaSeconds);
    this.founderBlimp.update(deltaSeconds, elapsedSeconds);
    this.cityHelicopter.update(deltaSeconds, elapsedSeconds);
    this.fallingSnow?.update(deltaSeconds, elapsedSeconds, view.focus, !view.reducedMotion);
  }

  dispose(): void {
    this.resources.disposeAll();
  }
}
