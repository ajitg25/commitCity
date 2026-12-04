import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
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

    const carGeo = resources.trackGeometry(new THREE.BoxGeometry(1.15, 0.72, 2.15));
    const lightGeo = resources.trackGeometry(new THREE.BoxGeometry(0.9, 0.2, 0.14));

    this.bodyMesh = new THREE.InstancedMesh(carGeo, materials.vehicleBody, count);
    this.bodyMesh.castShadow = true;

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
        this.dummy.position.set(a.pos, 0.44, a.laneCoord);
        this.dummy.rotation.set(0, rotY, 0);
        this.dummy.updateMatrix();
        this.bodyMesh.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(a.pos + a.direction * 1.1, 0.36, a.laneCoord);
        this.dummy.updateMatrix();
        this.headlightMesh.setMatrixAt(i, this.dummy.matrix);
      } else {
        this.dummy.position.set(a.laneCoord, 0.44, a.pos);
        this.dummy.rotation.set(0, rotY, 0);
        this.dummy.updateMatrix();
        this.bodyMesh.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(a.laneCoord, 0.36, a.pos + a.direction * 1.1);
        this.dummy.updateMatrix();
        this.headlightMesh.setMatrixAt(i, this.dummy.matrix);
      }
    }
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.headlightMesh.instanceMatrix.needsUpdate = true;
  }
}
