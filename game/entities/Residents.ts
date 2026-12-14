import * as THREE from "three";
import { PERSON_JOINTS, createPersonModel } from "@/game/assets/trafficModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import {
  getPlazaSpot,
  getResidentSpot,
  hashResidentSeed,
  pantsColorForSeed,
} from "@/lib/residents/rules";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import type { TowerData } from "@/types/developer";
import type { LocalAvatarConfig, ResidentAvatar } from "@/types/resident";

/** Sidewalk height matching the pedestrian crowd. */
const RESIDENT_GROUND_Y = 0.345;
/** Slow idle sway so residents look alive without walking off their plot. */
const SWAY_RATE = 1.15;
/** Walk-cycle radians per world unit, shared with the pedestrian crowd. */
const STRIDE_RATE = 3.4;

interface ResidentAgent {
  resident: ResidentAvatar;
  x: number;
  z: number;
  facing: number;
  phase: number;
  isViewer: boolean;
}

interface ViewerAvatarState {
  config: LocalAvatarConfig;
  group: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Mesh;
  hair: THREE.Mesh;
  legLeft: THREE.Mesh;
  legRight: THREE.Mesh;
  armLeft: THREE.Mesh;
  armRight: THREE.Mesh;
  /** Pulsing amber ring on the ground so the viewer can always find themselves. */
  groundRing: THREE.Mesh;
  /** Animated arrow cone bobbing above the avatar. */
  arrowMesh: THREE.Mesh;
  stridePhase: number;
  targetX: number;
  targetZ: number;
  targetFacing: number;
  stride: number;
  /** Spawn position, exposed so the camera can warp here. */
  spawnX: number;
  spawnZ: number;
}

function labelSpriteMaterial(
  draw: (ctx: CanvasRenderingContext2D) => void,
  width: number,
  height: number,
  resources: ResourceManager,
): THREE.SpriteMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = resources.trackTexture(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  return resources.trackMaterial(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    }),
  );
}

function pillSprite(
  text: string,
  accent: boolean,
  resources: ResourceManager,
): THREE.Sprite {
  const sprite = new THREE.Sprite(
    labelSpriteMaterial(
      (ctx) => {
        ctx.clearRect(0, 0, 320, 56);
        ctx.fillStyle = accent ? "rgba(251, 191, 36, 0.92)" : "rgba(9, 18, 36, 0.82)";
        ctx.beginPath();
        ctx.roundRect(8, 8, 304, 40, 20);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = accent ? "rgba(251, 191, 36, 0.9)" : "rgba(148, 163, 184, 0.6)";
        ctx.stroke();
        ctx.fillStyle = accent ? "#091224" : "#e2e8f0";
        ctx.font = "bold 20px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 160, 28, 288);
      },
      320,
      56,
      resources,
    ),
  );
  sprite.scale.set(6.8, 1.2, 1);
  return sprite;
}

/**
 * Street-level avatars for Gitropolis:
 * - Signed-in residents (server roster) idle on a deterministic sidewalk spot
 *   around their own tower, drawn with the same instanced low-poly person
 *   parts as the pedestrian crowd.
 * - The viewer gets their own dedicated avatar (local config, no login needed)
 *   which can roam the streets in Walk mode; a translucent ghost stands near
 *   the plaza until they choose "Become visible".
 */
export class ResidentAvatarSystem {
  readonly group = new THREE.Group();

  private towers: TowerData[];
  private materials: CityMaterialSet;
  private resources: ResourceManager;

  private torsoMesh: THREE.InstancedMesh | null = null;
  private headMesh: THREE.InstancedMesh | null = null;
  private hairMesh: THREE.InstancedMesh | null = null;
  private legMesh: THREE.InstancedMesh | null = null;
  private armMesh: THREE.InstancedMesh | null = null;

  private agents: ResidentAgent[] = [];
  private pickables: THREE.Mesh[] = [];
  private pickIndex = new Map<THREE.Mesh, ResidentAvatar>();
  private sprites: THREE.Sprite[] = [];
  private viewerRing: THREE.Mesh | null = null;
  private ghost: THREE.Group | null = null;
  private viewer: ViewerAvatarState | null = null;

  private model = createPersonModel();
  private base = new THREE.Object3D();
  private limbOffset = new THREE.Matrix4();
  private limbRotation = new THREE.Matrix4();
  private limbMatrix = new THREE.Matrix4();

  constructor(
    towers: TowerData[],
    materials: CityMaterialSet,
    resources: ResourceManager,
  ) {
    this.group.name = "Residents";
    this.towers = towers;
    this.materials = materials;
    this.resources = resources;
    this.setResidents([], null);
    this.refreshGhost();
  }

  /** Replaces the rendered server roster (signed-in residents). */
  setResidents(residents: ResidentAvatar[], viewerUsername: string | null): void {
    const viewerKey = viewerUsername?.toLowerCase() ?? null;

    this.clearRosterMeshes();
    this.agents = [];
    for (const resident of residents) {
      if (
        viewerKey &&
        resident.username.toLowerCase() === viewerKey &&
        this.viewer !== null
      ) {
        // The viewer already has a dedicated avatar; skip the roster duplicate.
        continue;
      }
      const seed = hashResidentSeed(`${resident.githubId}:${resident.username}`);
      const tower = this.towers.find(
        (t) => t.developer.username.toLowerCase() === resident.username.toLowerCase(),
      );
      const spot = tower
        ? getResidentSpot({ worldX: tower.worldX, worldZ: tower.worldZ }, seed)
        : getPlazaSpot(seed);
      this.agents.push({
        resident,
        x: spot.x,
        z: spot.z,
        facing: spot.facing,
        phase: ((seed % 100) / 100) * Math.PI * 2,
        isViewer:
          viewerKey !== null &&
          resident.username.toLowerCase() === viewerKey,
      });
    }

    this.buildInstancedPeople();
    this.buildRosterSpritesAndPickers();
    this.buildViewerRing();
    this.update(0, 0);
  }

  /**
   * Sets the viewer's own avatar. Anyone can become visible with a local
   * config; `null` returns them to the translucent ghost.
   */
  setViewerAvatar(config: LocalAvatarConfig | null): void {
    if (this.viewer) {
      this.group.remove(this.viewer.group);
      this.viewer.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          (child.material as THREE.Material).dispose();
        }
      });
      this.viewer = null;
    }
    if (!config) {
      this.refreshGhost();
      return;
    }

    const seed = hashResidentSeed(`viewer:${config.username ?? "guest"}`);
    const spot = getPlazaSpot(seed);
    const group = new THREE.Group();
    group.name = "ViewerAvatar";

    const shirtMaterial = this.resources.trackMaterial(
      new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.68 }),
    );
    const skinMaterial = this.resources.trackMaterial(
      new THREE.MeshStandardMaterial({ color: config.skinColor, roughness: 0.68 }),
    );
    const hairMaterial = this.resources.trackMaterial(
      new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.8 }),
    );
    const pantsMaterial = this.resources.trackMaterial(
      new THREE.MeshStandardMaterial({ color: pantsColorForSeed(seed), roughness: 0.8 }),
    );

    const mesh = (
      part: keyof typeof this.model,
      material: THREE.Material,
    ): THREE.Mesh =>
      new THREE.Mesh(this.resources.trackGeometry(this.model[part]), material);

    const torso = mesh("torso", shirtMaterial);
    const head = mesh("head", skinMaterial);
    const hair = mesh("hair", hairMaterial);
    torso.castShadow = true;
    group.add(torso, head, hair);

    const { hipX, hipY, shoulderX, shoulderY } = PERSON_JOINTS;
    const legLeft = mesh("legs", pantsMaterial);
    legLeft.position.set(-hipX, hipY, 0);
    const legRight = mesh("legs", pantsMaterial);
    legRight.position.set(hipX, hipY, 0);
    const armLeft = mesh("arms", skinMaterial);
    armLeft.position.set(-shoulderX, shoulderY, 0);
    const armRight = mesh("arms", skinMaterial);
    armRight.position.set(shoulderX, shoulderY, 0);
    group.add(legLeft, legRight, armLeft, armRight);

    const label = config.username
      ? `@${config.username} (you)`
      : "You (guest resident)";
    const nameSprite = pillSprite(label, true, this.resources);
    nameSprite.position.set(0, 2.35, 0);
    group.add(nameSprite);

    // Pulsing amber "YOU ▼" arrow cone so the viewer can always spot themselves.
    const arrowGeo = new THREE.ConeGeometry(0.38, 0.72, 8);
    arrowGeo.rotateX(Math.PI); // point downward
    const arrowMat = this.resources.trackMaterial(
      new THREE.MeshBasicMaterial({ color: "#fbbf24" }),
    );
    const arrowMesh = new THREE.Mesh(this.resources.trackGeometry(arrowGeo), arrowMat);
    arrowMesh.position.set(0, 4.1, 0);
    group.add(arrowMesh);

    // Golden ring flat on the ground directly under the avatar.
    const ringGeo = new THREE.RingGeometry(0.72, 1.08, 32);
    const ringMat = this.resources.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: "#fbbf24",
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const groundRing = new THREE.Mesh(this.resources.trackGeometry(ringGeo), ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.set(0, 0.06, 0);
    group.add(groundRing);

    if (config.statusText) {
      const statusSprite = new THREE.Sprite(
        labelSpriteMaterial(
          (ctx) => {
            ctx.clearRect(0, 0, 360, 64);
            ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
            ctx.beginPath();
            ctx.roundRect(8, 8, 344, 48, 24);
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
            ctx.stroke();
            ctx.fillStyle = "#e0f2fe";
            ctx.font = "500 20px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`${config.statusEmoji ?? "💬"} ${config.statusText}`, 180, 33, 328);
          },
          360,
          64,
          this.resources,
        ),
      );
      statusSprite.position.set(0, 3.25, 0);
      statusSprite.scale.set(6.8, 1.2, 1);
      group.add(statusSprite);
    }

    group.position.set(spot.x, RESIDENT_GROUND_Y, spot.z);
    group.rotation.y = spot.facing;
    this.group.add(group);

    this.viewer = {
      config,
      group,
      torso,
      head,
      hair,
      legLeft,
      legRight,
      armLeft,
      armRight,
      groundRing,
      arrowMesh,
      stridePhase: 0,
      targetX: spot.x,
      targetZ: spot.z,
      targetFacing: spot.facing,
      stride: 0,
      spawnX: spot.x,
      spawnZ: spot.z,
    };
    this.refreshGhost();
  }

  /** Feeds the walk controller's avatar state into the viewer avatar. */
  applyViewerWalk(state: {
    x: number;
    z: number;
    heading: number;
    stride: number;
  }): void {
    if (!this.viewer) return;
    this.viewer.targetX = state.x;
    this.viewer.targetZ = state.z;
    this.viewer.targetFacing = state.heading;
    this.viewer.stride = state.stride;
  }

  /** The spawn position for the camera to warp to when walk mode starts. */
  getViewerSpawn(): { x: number; z: number; heading: number } {
    if (this.viewer) {
      return {
        x: this.viewer.spawnX,
        z: this.viewer.spawnZ,
        heading: this.viewer.targetFacing,
      };
    }
    return { x: 18, z: 22, heading: Math.PI * 0.75 };
  }

  getPickableMeshes(): THREE.Object3D[] {
    return this.pickables;
  }

  resolveResidentFromMesh(mesh: THREE.Object3D): ResidentAvatar | null {
    return mesh instanceof THREE.Mesh ? (this.pickIndex.get(mesh) ?? null) : null;
  }

  private clearRosterMeshes(): void {
    for (const meshToDrop of [
      this.torsoMesh,
      this.headMesh,
      this.hairMesh,
      this.legMesh,
      this.armMesh,
    ]) {
      if (!meshToDrop) continue;
      this.group.remove(meshToDrop);
      meshToDrop.dispose();
    }
    this.torsoMesh = null;
    this.headMesh = null;
    this.hairMesh = null;
    this.legMesh = null;
    this.armMesh = null;

    for (const sprite of this.sprites) {
      this.group.remove(sprite);
      sprite.material.dispose();
    }
    this.sprites = [];

    for (const pickMesh of this.pickables) {
      this.group.remove(pickMesh);
      pickMesh.geometry.dispose();
      (pickMesh.material as THREE.Material).dispose();
    }
    this.pickables = [];
    this.pickIndex.clear();

    if (this.viewerRing) {
      this.group.remove(this.viewerRing);
      this.viewerRing.geometry.dispose();
      (this.viewerRing.material as THREE.Material).dispose();
      this.viewerRing = null;
    }
  }

  private refreshGhost(): void {
    if (this.ghost) {
      this.group.remove(this.ghost);
      this.ghost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          (child.material as THREE.Material).dispose();
        }
      });
      this.ghost = null;
    }
    if (this.viewer) return;

    const ghost = new THREE.Group();
    ghost.name = "VisitorGhost";
    const material = this.resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: "#dbeafe",
        transparent: true,
        opacity: 0.42,
        roughness: 0.9,
        depthWrite: false,
      }),
    );
    for (const geometry of [
      this.model.torso,
      this.model.head,
      this.model.hair,
      this.model.legs,
      this.model.arms,
    ]) {
      ghost.add(new THREE.Mesh(this.resources.trackGeometry(geometry), material));
    }
    const spotAngle = Math.PI / 7;
    ghost.position.set(
      Math.cos(spotAngle) * 30,
      RESIDENT_GROUND_Y,
      Math.sin(spotAngle) * 30,
    );
    ghost.rotation.y = spotAngle + Math.PI;
    ghost.add(pillSprite("You're invisible — pick an avatar", false, this.resources).translateY(2.35));
    this.group.add(ghost);
    this.ghost = ghost;
  }

  private makePartMesh(
    geometry: THREE.BufferGeometry,
    instances: number,
  ): THREE.InstancedMesh {
    const instanced = new THREE.InstancedMesh(
      this.resources.trackGeometry(geometry),
      this.materials.pedestrianBody,
      instances,
    );
    instanced.castShadow = true;
    instanced.frustumCulled = false;
    this.group.add(instanced);
    return instanced;
  }

  private buildInstancedPeople(): void {
    const count = this.agents.length;
    if (count === 0) return;

    this.torsoMesh = this.makePartMesh(this.model.torso, count);
    this.headMesh = this.makePartMesh(this.model.head, count);
    this.hairMesh = this.makePartMesh(this.model.hair, count);
    this.legMesh = this.makePartMesh(this.model.legs, count * 2);
    this.armMesh = this.makePartMesh(this.model.arms, count * 2);

    const shirt = new THREE.Color();
    const skin = new THREE.Color();
    const hair = new THREE.Color();
    const pants = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const { resident } = this.agents[i];
      const seed = hashResidentSeed(`${resident.githubId}:${resident.username}`);
      shirt.set(resident.shirtColor);
      skin.set(resident.skinColor);
      hair.set(resident.hairColor);
      pants.set(pantsColorForSeed(seed));
      this.torsoMesh!.setColorAt(i, shirt);
      this.headMesh!.setColorAt(i, skin);
      this.hairMesh!.setColorAt(i, hair);
      this.legMesh!.setColorAt(i * 2, pants);
      this.legMesh!.setColorAt(i * 2 + 1, pants);
      this.armMesh!.setColorAt(i * 2, skin);
      this.armMesh!.setColorAt(i * 2 + 1, skin);
    }
    for (const meshToFlush of [this.torsoMesh, this.headMesh, this.hairMesh, this.legMesh, this.armMesh]) {
      if (meshToFlush?.instanceColor) meshToFlush.instanceColor.needsUpdate = true;
    }
  }

  private addRosterSprite(
    draw: (ctx: CanvasRenderingContext2D) => void,
    width: number,
    height: number,
    position: THREE.Vector3,
    scale: THREE.Vector3,
  ): void {
    const material = labelSpriteMaterial(draw, width, height, this.resources);
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.scale.copy(scale);
    this.group.add(sprite);
    this.sprites.push(sprite);
  }

  private buildRosterSpritesAndPickers(): void {
    for (const agent of this.agents) {
      const resident = agent.resident;
      const status = resident.statusText
        ? `${resident.statusEmoji ?? "💬"} ${resident.statusText}`
        : null;

      this.addRosterSprite(
        (ctx) => {
          ctx.clearRect(0, 0, 300, 56);
          ctx.fillStyle = agent.isViewer ? "rgba(251, 191, 36, 0.92)" : "rgba(9, 18, 36, 0.82)";
          ctx.beginPath();
          ctx.roundRect(6, 6, 288, 44, 22);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = agent.isViewer ? "rgba(251, 191, 36, 0.9)" : "rgba(148, 163, 184, 0.6)";
          ctx.stroke();
          ctx.fillStyle = agent.isViewer ? "#091224" : "#e2e8f0";
          ctx.font = "bold 22px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`@${resident.username}`, 150, 29, 272);
        },
        300,
        56,
        new THREE.Vector3(agent.x, RESIDENT_GROUND_Y + 2.35, agent.z),
        new THREE.Vector3(6.4, 1.2, 1),
      );

      if (status) {
        this.addRosterSprite(
          (ctx) => {
            ctx.clearRect(0, 0, 360, 64);
            ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
            ctx.beginPath();
            ctx.roundRect(8, 8, 344, 48, 24);
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
            ctx.stroke();
            ctx.fillStyle = "#e0f2fe";
            ctx.font = "500 20px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(status, 180, 33, 328);
          },
          360,
          64,
          new THREE.Vector3(agent.x, RESIDENT_GROUND_Y + 3.25, agent.z),
          new THREE.Vector3(6.8, 1.2, 1),
        );
      }

      const pickGeometry = new THREE.CylinderGeometry(0.75, 0.75, 2.4, 8);
      const pickMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const pickMesh = new THREE.Mesh(
        this.resources.trackGeometry(pickGeometry),
        this.resources.trackMaterial(pickMaterial),
      );
      pickMesh.position.set(agent.x, RESIDENT_GROUND_Y + 1.2, agent.z);
      this.group.add(pickMesh);
      this.pickables.push(pickMesh);
      this.pickIndex.set(pickMesh, resident);
    }
  }

  private buildViewerRing(): void {
    const viewerAgent = this.agents.find((a) => a.isViewer);
    if (!viewerAgent) return;
    const geometry = new THREE.RingGeometry(0.9, 1.25, 32);
    const material = new THREE.MeshBasicMaterial({
      color: "#fbbf24",
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(
      this.resources.trackGeometry(geometry),
      this.resources.trackMaterial(material),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(viewerAgent.x, RESIDENT_GROUND_Y + 0.05, viewerAgent.z);
    this.group.add(ring);
    this.viewerRing = ring;
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    if (this.ghost) {
      this.ghost.position.y =
        RESIDENT_GROUND_Y + Math.sin(elapsedSeconds * 1.4) * 0.12;
      this.ghost.rotation.y += deltaSeconds * 0.25;
    }

    if (this.viewer) {
      const viewer = this.viewer;
      const dx = viewer.targetX - viewer.group.position.x;
      const dz = viewer.targetZ - viewer.group.position.z;
      const travel = Math.hypot(dx, dz);
      const smoothing = 1 - Math.exp(-deltaSeconds * 9);
      if (travel > 0.02) {
        viewer.group.position.x += dx * smoothing;
        viewer.group.position.z += dz * smoothing;
      } else {
        viewer.group.position.x = viewer.targetX;
        viewer.group.position.z = viewer.targetZ;
      }

      let facingDelta = viewer.targetFacing - viewer.group.rotation.y;
      facingDelta = Math.atan2(Math.sin(facingDelta), Math.cos(facingDelta));
      viewer.group.rotation.y += facingDelta * smoothing;

      const moving = viewer.stride > 0.05 || travel > 0.6;
      const cycleRate = moving ? STRIDE_RATE * (viewer.stride > 0.05 ? viewer.stride : 1) : SWAY_RATE * 0.4;
      viewer.stridePhase += cycleRate * (moving ? 7.5 : 1) * deltaSeconds;
      const swing = moving
        ? Math.sin(viewer.stridePhase)
        : Math.sin(elapsedSeconds * SWAY_RATE) * 0.2;
      viewer.group.position.y =
        RESIDENT_GROUND_Y + (moving ? Math.abs(Math.sin(viewer.stridePhase)) * 0.035 : 0);
      const legSwing = moving ? swing * 0.6 : swing * 0.12;
      viewer.legLeft.rotation.x = legSwing;
      viewer.legRight.rotation.x = -legSwing;
      viewer.armLeft.rotation.x = -legSwing * 0.8;
      viewer.armRight.rotation.x = legSwing * 0.8;
    }

    if (!this.torsoMesh || this.agents.length === 0) return;

    for (let i = 0; i < this.agents.length; i += 1) {
      const agent = this.agents[i];
      const sway = Math.sin(elapsedSeconds * SWAY_RATE + agent.phase);
      const bob = Math.abs(sway) * 0.03;
      this.base.position.set(agent.x, RESIDENT_GROUND_Y + bob, agent.z);
      this.base.rotation.set(0, agent.facing, sway * 0.04);
      this.base.updateMatrix();
      this.torsoMesh.setMatrixAt(i, this.base.matrix);
      this.headMesh!.setMatrixAt(i, this.base.matrix);
      this.hairMesh!.setMatrixAt(i, this.base.matrix);
      const { hipX, hipY, shoulderX, shoulderY } = PERSON_JOINTS;
      this.setLimb(this.legMesh!, i * 2, -hipX, hipY, sway * 0.1);
      this.setLimb(this.legMesh!, i * 2 + 1, hipX, hipY, -sway * 0.1);
      this.setLimb(this.armMesh!, i * 2, -shoulderX, shoulderY, -sway * 0.16);
      this.setLimb(this.armMesh!, i * 2 + 1, shoulderX, shoulderY, sway * 0.16);
    }
    this.torsoMesh.instanceMatrix.needsUpdate = true;
    this.headMesh!.instanceMatrix.needsUpdate = true;
    this.hairMesh!.instanceMatrix.needsUpdate = true;
    this.legMesh!.instanceMatrix.needsUpdate = true;
    this.armMesh!.instanceMatrix.needsUpdate = true;
  }

  private setLimb(
    mesh: THREE.InstancedMesh,
    index: number,
    offsetX: number,
    jointY: number,
    angle: number,
  ): void {
    this.limbOffset.makeTranslation(offsetX, jointY, 0);
    this.limbRotation.makeRotationX(angle);
    this.limbMatrix
      .copy(this.base.matrix)
      .multiply(this.limbOffset)
      .multiply(this.limbRotation);
    mesh.setMatrixAt(index, this.limbMatrix);
  }
}
