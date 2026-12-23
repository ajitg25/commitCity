import * as THREE from "three";
import { PERSON_JOINTS, createPersonModel } from "@/game/assets/trafficModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { createSantaHatGeometry } from "@/game/entities/santaHat";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import { defaultTheme } from "@/game/themes/defaultTheme";
import type { CityTheme, PedestrianLook } from "@/game/themes/CityTheme";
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
  /** Walk-cycle phase in radians, advanced by distance travelled. */
  stridePhase: number;
}

/** Model origin is at the feet; this is the sidewalk surface height. */
const PEDESTRIAN_GROUND_Y = 0.345;
/** Radians of stride per world unit walked. */
const STRIDE_RATE = 3.4;
const LEG_SWING = 0.6;
const ARM_SWING = 0.5;

export const SKIN_TONES = [
  "#f5d0b0",
  "#e8b48a",
  "#d29a6a",
  "#a8714a",
  "#7a4b2f",
  "#52331f",
] as const;

/** Today's palettes live in defaultTheme; these names stay for tests and tools. */
export const SHIRT_COLORS = defaultTheme.pedestrian.shirt;
export const PANTS_COLORS = defaultTheme.pedestrian.pants;
export const HAIR_COLORS = defaultTheme.pedestrian.hair;
const DEFAULT_PALETTE: PedestrianLook = defaultTheme.pedestrian;

export interface PedestrianColors {
  shirt: string;
  skin: string;
  hair: string;
  pants: string;
}

/**
 * Picks one person's colours. The draw order (shirt, skin, hair, pants) is part of
 * the look: the city's single random stream continues after it, so never reorder.
 */
export function pickPedestrianColors(
  rng: SeededRandom,
  palette: PedestrianLook = DEFAULT_PALETTE
): PedestrianColors {
  return {
    shirt: rng.pick(palette.shirt),
    skin: rng.pick(SKIN_TONES), // skin tones never change in any theme
    hair: rng.pick(palette.hair),
    pants: rng.pick(palette.pants),
  };
}

/** Same choice from a bare seed, for tests and tools. */
export function pedestrianColorsForSeed(seed: number | string): PedestrianColors {
  return pickPedestrianColors(new SeededRandom(seed));
}

/**
 * Lightweight instanced pedestrians strolling along block perimeters and parks.
 * Each person is five instanced parts (torso, head, hair, legs, arms) so skin,
 * hair, shirt and trousers vary per person and arms and legs swing as they walk.
 */
export class PedestrianSystem {
  readonly group = new THREE.Group();
  private torsoMesh: THREE.InstancedMesh;
  private headMesh: THREE.InstancedMesh;
  private hairMesh: THREE.InstancedMesh;
  /** One Santa hat per person, sharing the head transform. Null unless the theme turns hats on. */
  readonly hatMesh: THREE.InstancedMesh | null = null;
  /** Two instances per person: index 2i is left, 2i + 1 is right. */
  private legMesh: THREE.InstancedMesh;
  private armMesh: THREE.InstancedMesh;
  private agents: PedestrianAgent[] = [];

  private base = new THREE.Object3D();
  private limbOffset = new THREE.Matrix4();
  private limbRotation = new THREE.Matrix4();
  private limbMatrix = new THREE.Matrix4();

  constructor(
    world: CityWorldData,
    count: number,
    materials: CityMaterialSet,
    resources: ResourceManager,
    theme: CityTheme = defaultTheme
  ) {
    this.group.name = "Pedestrians";
    const rng = new SeededRandom(
      hashString(`pedestrians:${world.config.id}:${world.config.seed}`)
    );

    const model = createPersonModel();
    const make = (geometry: THREE.BufferGeometry, instances: number) => {
      const mesh = new THREE.InstancedMesh(
        resources.trackGeometry(geometry),
        materials.pedestrianBody,
        instances
      );
      mesh.castShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    this.torsoMesh = make(model.torso, count);
    this.headMesh = make(model.head, count);
    this.hairMesh = make(model.hair, count);
    this.legMesh = make(model.legs, count * 2);
    this.armMesh = make(model.arms, count * 2);
    if (theme.features.santaHats) {
      this.hatMesh = make(createSantaHatGeometry(), count);
    }

    const shirt = new THREE.Color();
    const skin = new THREE.Color();
    const hair = new THREE.Color();
    const pants = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const block = rng.pick(world.blocks);
      this.agents.push({
        centerX: block.x,
        centerZ: block.z,
        halfW: block.width * 0.47,
        halfD: block.depth * 0.47,
        progress: rng.range(0, 4),
        speed: rng.range(0.055, 0.11),
        direction: rng.chance(0.5) ? 1 : -1,
        stridePhase: rng.range(0, Math.PI * 2),
      });

      const picked = pickPedestrianColors(rng, theme.pedestrian);
      shirt.set(picked.shirt);
      skin.set(picked.skin);
      hair.set(picked.hair);
      pants.set(picked.pants);

      this.torsoMesh.setColorAt(i, shirt);
      this.headMesh.setColorAt(i, skin);
      this.hairMesh.setColorAt(i, hair);
      this.legMesh.setColorAt(i * 2, pants);
      this.legMesh.setColorAt(i * 2 + 1, pants);
      this.armMesh.setColorAt(i * 2, skin);
      this.armMesh.setColorAt(i * 2 + 1, skin);
    }

    for (const mesh of [
      this.torsoMesh,
      this.headMesh,
      this.hairMesh,
      this.legMesh,
      this.armMesh,
    ]) {
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.update(0);
  }

  private setLimb(
    mesh: THREE.InstancedMesh,
    index: number,
    offsetX: number,
    jointY: number,
    angle: number
  ): void {
    this.limbOffset.makeTranslation(offsetX, jointY, 0);
    this.limbRotation.makeRotationX(angle);
    this.limbMatrix
      .copy(this.base.matrix)
      .multiply(this.limbOffset)
      .multiply(this.limbRotation);
    mesh.setMatrixAt(index, this.limbMatrix);
  }

  update(deltaSeconds: number): void {
    for (let i = 0; i < this.agents.length; i += 1) {
      const p = this.agents[i];
      const edgeLength = (Math.floor(p.progress) % 2 === 0 ? p.halfW : p.halfD) * 2;
      const worldSpeed = p.speed * edgeLength;
      p.progress = (p.progress + p.speed * p.direction * deltaSeconds + 4) % 4;
      p.stridePhase += worldSpeed * STRIDE_RATE * deltaSeconds;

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

      // Face the way they are walking along the block edge (model faces +Z)
      const edge = Math.floor(t) % 4;
      const heading = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][edge];
      const facing = p.direction > 0 ? heading : heading + Math.PI;

      const swing = Math.sin(p.stridePhase);
      const bob = Math.abs(swing) * 0.035;
      this.base.position.set(x, PEDESTRIAN_GROUND_Y + bob, z);
      this.base.rotation.set(0, facing, 0);
      this.base.updateMatrix();

      this.torsoMesh.setMatrixAt(i, this.base.matrix);
      this.headMesh.setMatrixAt(i, this.base.matrix);
      this.hairMesh.setMatrixAt(i, this.base.matrix);
      this.hatMesh?.setMatrixAt(i, this.base.matrix);

      const { hipX, hipY, shoulderX, shoulderY } = PERSON_JOINTS;
      this.setLimb(this.legMesh, i * 2, -hipX, hipY, swing * LEG_SWING);
      this.setLimb(this.legMesh, i * 2 + 1, hipX, hipY, -swing * LEG_SWING);
      // Arms swing opposite to the leg on the same side
      this.setLimb(this.armMesh, i * 2, -shoulderX, shoulderY, -swing * ARM_SWING);
      this.setLimb(this.armMesh, i * 2 + 1, shoulderX, shoulderY, swing * ARM_SWING);
    }

    this.torsoMesh.instanceMatrix.needsUpdate = true;
    this.headMesh.instanceMatrix.needsUpdate = true;
    this.hairMesh.instanceMatrix.needsUpdate = true;
    this.legMesh.instanceMatrix.needsUpdate = true;
    this.armMesh.instanceMatrix.needsUpdate = true;
    if (this.hatMesh) this.hatMesh.instanceMatrix.needsUpdate = true;
  }

  /** Head instances, exposed so tests can check other parts follow them. */
  get heads(): THREE.InstancedMesh {
    return this.headMesh;
  }
}
