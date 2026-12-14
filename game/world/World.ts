import * as THREE from "three";
import { GAME_CONFIG } from "@/config/game";
import { ResourceManager } from "@/game/core/ResourceManager";
import { FounderBlimp } from "@/game/entities/FounderBlimp";
import { CityHelicopter } from "@/game/entities/CityHelicopter";
import { PedestrianSystem } from "@/game/entities/Pedestrian";
import { ResidentAvatarSystem } from "@/game/entities/Residents";
import { VehicleSystem } from "@/game/entities/Vehicle";
import { createCityEnvironmentMeshes } from "@/game/rendering/InstancedBuildings";
import { createInstancedTrees } from "@/game/rendering/InstancedTrees";
import { createCityMaterials, type CityMaterialSet } from "@/game/rendering/Materials";
import { TowerLabels } from "@/game/rendering/TowerLabels";
import { TowerRenderer } from "@/game/rendering/TowerRenderer";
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
  readonly residents: ResidentAvatarSystem;
  readonly founderBlimp: FounderBlimp;
  readonly cityHelicopter: CityHelicopter;

  constructor(worldData: CityWorldData) {
    this.root.name = `CityWorld:${worldData.config.id}`;
    this.materials = createCityMaterials(this.resources);

    this.environment = new WorldEnvironment(
      worldData.worldSize,
      worldData.config.seed,
      this.resources
    );
    this.root.add(this.environment.group);

    const envGroup = createCityEnvironmentMeshes(
      worldData,
      this.materials,
      this.resources
    );
    this.root.add(envGroup);

    const treeGroup = createInstancedTrees(
      worldData.trees,
      this.materials,
      this.resources
    );
    this.root.add(treeGroup);

    this.towerRenderer = new TowerRenderer(
      worldData.towers,
      this.materials,
      this.resources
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
      this.resources
    );
    this.root.add(this.pedestrians.group);

    this.residents = new ResidentAvatarSystem(
      worldData.towers,
      this.materials,
      this.resources
    );
    this.root.add(this.residents.group);

    this.founderBlimp = new FounderBlimp(worldData, this.resources);
    this.root.add(this.founderBlimp.group);

    this.cityHelicopter = new CityHelicopter(worldData, this.resources);
    this.root.add(this.cityHelicopter.group);
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    this.environment.update(deltaSeconds);
    this.towerRenderer.update(deltaSeconds, elapsedSeconds);
    this.vehicles.update(deltaSeconds);
    this.pedestrians.update(deltaSeconds);
    this.residents.update(deltaSeconds, elapsedSeconds);
    this.founderBlimp.update(deltaSeconds, elapsedSeconds);
    this.cityHelicopter.update(deltaSeconds, elapsedSeconds);
  }

  dispose(): void {
    this.resources.disposeAll();
  }
}
