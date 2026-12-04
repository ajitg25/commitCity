import * as THREE from "three";
import { ResourceManager } from "@/game/core/ResourceManager";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import type { CityWorldData } from "@/types/game";

interface PedestrianAgent {
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  progress: number;
  speed: number;
  direction: 1 | -1;
}

const PEDESTRIAN_COLORS = [
  "#f8fafc",
  "#fde047",
  "#60a5fa",
  "#f472b6",
  "#4ade80",
  "#fb923c",
] as const;

/**
 * Lightweight instanced pedestrians strolling along block perimeters and parks.
 */
export class PedestrianSystem {
  readonly mesh: THREE.InstancedMesh;
  private agents: PedestrianAgent[] = [];
  private dummy = new THREE.Object3D();

  constructor(
    world: CityWorldData,
    count: number,
    materials: CityMaterialSet,
    resources: ResourceManager
  ) {
    const rng = new SeededRandom(hashString(`pedestrians:${world.config.id}:${world.config.seed}`));
    const pedGeo = resources.trackGeometry(new THREE.BoxGeometry(0.42, 1.15, 0.42));

    this.mesh = new THREE.InstancedMesh(pedGeo, materials.pedestrianBody, count);
    this.mesh.castShadow = true;

    const color = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const block = rng.pick(world.blocks);
      this.agents.push({
        centerX: block.x,
        centerZ: block.z,
        halfW: block.width * 0.47,
        halfD: block.depth * 0.47,
        progress: rng.range(0, 4),
        speed: rng.range(0.14, 0.28),
        direction: rng.chance(0.5) ? 1 : -1,
      });
      color.set(rng.pick(PEDESTRIAN_COLORS));
      this.mesh.setColorAt(i, color);
    }

    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.update(0);
  }

  update(deltaSeconds: number): void {
    for (let i = 0; i < this.agents.length; i += 1) {
      const p = this.agents[i];
      p.progress = (p.progress + p.speed * p.direction * deltaSeconds + 4) % 4;

      let x = p.centerX;
      let z = p.centerZ;
      const t = p.progress;
      if (t < 1) {
        x += -p.halfW + t * (p.halfW * 2);
        z += -p.halfD;
      } else if (t < 2) {
        x += p.halfW;
        z += -p.halfD + (t - 1) * (p.halfD * 2);
      } else if (t < 3) {
        x += p.halfW - (t - 2) * (p.halfW * 2);
        z += p.halfD;
      } else {
        x += -p.halfW;
        z += p.halfD - (t - 3) * (p.halfD * 2);
      }

      const bob = Math.abs(Math.sin(t * Math.PI * 10)) * 0.08;
      this.dummy.position.set(x, 0.92 + bob, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
