import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import { createCarModel } from "@/game/assets/trafficModels";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import type { CityWorldData } from "@/types/game";

interface VehicleAgent {
  axis: "x" | "z";
  laneCoord: number;
  pos: number;
  speed: number;
  direction: 1 | -1;
  color: string;
}

/** Model origin sits at wheel level; road surface is just below this. */
const CAR_GROUND_Y = 0.08;
const CAR_NOSE_Z = 1.2;
const CAR_LAMP_HEIGHT = 0.4;

const VEHICLE_COLORS = [
  "#f43f5e",
  "#38bdf8",
  "#facc15",
  "#34d399",
  "#fb923c",
  "#f8fafc",
] as const;

/**
 * Lightweight instanced vehicle traffic with night-reactive headlights
 * cruising cleanly along the city's road grid.
 */
export class VehicleSystem {
  readonly group = new THREE.Group();
  readonly bodyMesh: THREE.InstancedMesh;
  readonly detailsMesh: THREE.InstancedMesh;
  readonly headlightMesh: THREE.InstancedMesh;
  private agents: VehicleAgent[] = [];
  private halfWorld: number;
  private dummy = new THREE.Object3D();

  constructor(
    world: CityWorldData,
    count: number,
    materials: CityMaterialSet,
    resources: ResourceManager
  ) {
    this.group.name = "VehicleTraffic";
    const rng = new SeededRandom(hashString(`vehicles:${world.config.id}:${world.config.seed}`));
    this.halfWorld = world.worldSize / 2 - 2;

    const roadXCoords = Array.from(
      new Set(
        world.roads
          .filter((r) => r.orientation === "vertical")
          .map((r) => r.x)
      )
    );
    const roadZCoords = Array.from(
      new Set(
        world.roads
          .filter((r) => r.orientation === "horizontal")
          .map((r) => r.z)
      )
    );

    const model = createCarModel();
    const carBodyGeo = resources.trackGeometry(model.body);
    const carDetailsGeo = resources.trackGeometry(model.details);

    // Two glowing lamps at the nose that brighten at night
    const lampLeft = new THREE.BoxGeometry(0.24, 0.12, 0.06);
    lampLeft.translate(-0.4, CAR_LAMP_HEIGHT, CAR_NOSE_Z);
    const lampRight = new THREE.BoxGeometry(0.24, 0.12, 0.06);
    lampRight.translate(0.4, CAR_LAMP_HEIGHT, CAR_NOSE_Z);
    const lightGeo = resources.trackGeometry(
      mergeGeometries([lampLeft, lampRight], false)
    );
    lampLeft.dispose();
    lampRight.dispose();

    this.bodyMesh = new THREE.InstancedMesh(carBodyGeo, materials.vehicleBody, count);
    this.bodyMesh.castShadow = true;
    this.detailsMesh = new THREE.InstancedMesh(
      carDetailsGeo,
      materials.vehicleDetails,
      count
    );
    this.detailsMesh.castShadow = true;

    this.headlightMesh = new THREE.InstancedMesh(
      lightGeo,
      materials.vehicleHeadlight,
      count
    );

    const color = new THREE.Color();
    const laneShift = world.config.roadWidth * 0.24;

    for (let i = 0; i < count; i += 1) {
      const axis: "x" | "z" = i % 2 === 0 ? "x" : "z";
      const direction: 1 | -1 = rng.chance(0.5) ? 1 : -1;
      const baseRoad =
        axis === "x"
          ? rng.pick(roadZCoords)
          : rng.pick(roadXCoords);
      const laneCoord = baseRoad + direction * laneShift;
      const agent: VehicleAgent = {
        axis,
        laneCoord,
        pos: rng.range(-this.halfWorld, this.halfWorld),
        speed: rng.range(8.0, 15.0),
        direction,
        color: rng.pick(VEHICLE_COLORS),
      };
      this.agents.push(agent);
      color.set(agent.color);
      this.bodyMesh.setColorAt(i, color);
    }

    if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
    this.update(0);
    this.group.add(this.bodyMesh);
    this.group.add(this.detailsMesh);
    this.group.add(this.headlightMesh);
  }

  update(deltaSeconds: number): void {
    const bound = this.halfWorld;
    const span = bound * 2;

    for (let i = 0; i < this.agents.length; i += 1) {
      const a = this.agents[i];
      a.pos += a.speed * a.direction * deltaSeconds;
      if (a.pos > bound) a.pos -= span;
      if (a.pos < -bound) a.pos += span;

      const rotY =
        a.axis === "x"
          ? a.direction > 0
            ? Math.PI / 2
            : -Math.PI / 2
          : a.direction > 0
            ? 0
            : Math.PI;

      if (a.axis === "x") {
        this.dummy.position.set(a.pos, CAR_GROUND_Y, a.laneCoord);
      } else {
        this.dummy.position.set(a.laneCoord, CAR_GROUND_Y, a.pos);
      }
      this.dummy.rotation.set(0, rotY, 0);
      this.dummy.updateMatrix();
      this.bodyMesh.setMatrixAt(i, this.dummy.matrix);
      this.detailsMesh.setMatrixAt(i, this.dummy.matrix);
      this.headlightMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.detailsMesh.instanceMatrix.needsUpdate = true;
    this.headlightMesh.instanceMatrix.needsUpdate = true;
  }
}
