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
import type { ResidentAvatar } from "@/types/resident";

/** Sidewalk height matching the pedestrian crowd. */
const RESIDENT_GROUND_Y = 0.345;
/** Slow idle sway so residents look alive without walking off their plot. */
const SWAY_RATE = 1.15;

interface ResidentAgent {
  resident: ResidentAvatar;
  x: number;
  z: number;
  facing: number;
  phase: number;
  isViewer: boolean;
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

/**
 * Signed-in GitHub users as street-level avatars. Each resident is drawn with
 * the same instanced low-poly person parts as the pedestrian crowd (so the
 * look stays cheap), plus a floating name pill, an optional status bubble and
 * an invisible pick cylinder for hover / click interactions. Signed-out
 * visitors instead see a translucent ghost near the plaza — the
 * "you're invisible until you sign in" loop from the blueprint.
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
  }

  /** Replaces the rendered roster. `viewerUsername` highlights the signed-in user. */
  setResidents(residents: ResidentAvatar[], viewerUsername: string | null): void {
    this.clearDynamicMeshes();

    const viewerKey = viewerUsername?.toLowerCase() ?? null;
    this.agents = residents.map((resident) => {
      const seed = hashResidentSeed(`${resident.githubId}:${resident.username}`);
      const tower = this.towers.find(
        (t) => t.developer.username.toLowerCase() === resident.username.toLowerCase(),
      );
      const spot = tower
        ? getResidentSpot({ worldX: tower.worldX, worldZ: tower.worldZ }, seed)
        : getPlazaSpot(seed);
      return {
        resident,
        x: spot.x,
        z: spot.z,
        facing: spot.facing,
        phase: (seed % 100) / 100 * Math.PI * 2,
        isViewer: resident.username.toLowerCase() === viewerKey,
      };
    });

    this.buildInstancedPeople();
    this.buildSpritesAndPickers();
    this.buildViewerRing();
    this.buildGhost(viewerUsername === null || viewerUsername === "");
    this.update(0, 0);
  }

  getPickableMeshes(): THREE.Object3D[] {
    return this.pickables;
  }

  resolveResidentFromMesh(mesh: THREE.Object3D): ResidentAvatar | null {
    return mesh instanceof THREE.Mesh ? (this.pickIndex.get(mesh) ?? null) : null;
  }

  private clearDynamicMeshes(): void {
    for (const mesh of [
      this.torsoMesh,
      this.headMesh,
      this.hairMesh,
      this.legMesh,
      this.armMesh,
    ]) {
      if (!mesh) continue;
      this.group.remove(mesh);
      mesh.dispose();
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

    for (const mesh of this.pickables) {
      this.group.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.pickables = [];
    this.pickIndex.clear();

    if (this.viewerRing) {
      this.group.remove(this.viewerRing);
      this.viewerRing.geometry.dispose();
      (this.viewerRing.material as THREE.Material).dispose();
      this.viewerRing = null;
    }

    if (this.ghost) {
      this.group.remove(this.ghost);
      this.ghost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          (child.material as THREE.Material).dispose();
        }
      });
      this.ghost = null;
    }
  }

  private makePartMesh(
    geometry: THREE.BufferGeometry,
    instances: number,
  ): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(
      this.resources.trackGeometry(geometry),
      this.materials.pedestrianBody,
      instances,
    );
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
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
    for (const mesh of [this.torsoMesh, this.headMesh, this.hairMesh, this.legMesh, this.armMesh]) {
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private addSprite(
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

  private buildSpritesAndPickers(): void {
    for (const agent of this.agents) {
      const resident = agent.resident;
      const status = resident.statusText
        ? `${resident.statusEmoji ?? "💬"} ${resident.statusText}`
        : null;

      this.addSprite(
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
          const label = agent.isViewer
            ? `@${resident.username} (you)`
            : `@${resident.username}`;
          ctx.fillText(label, 150, 29, 272);
        },
        300,
        56,
        new THREE.Vector3(agent.x, RESIDENT_GROUND_Y + 2.35, agent.z),
        new THREE.Vector3(6.4, 1.2, 1),
      );

      if (status) {
        this.addSprite(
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
    const viewer = this.agents.find((a) => a.isViewer);
    if (!viewer) return;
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
    ring.position.set(viewer.x, RESIDENT_GROUND_Y + 0.05, viewer.z);
    this.group.add(ring);
    this.viewerRing = ring;
  }

  private buildGhost(show: boolean): void {
    if (!show) return;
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
      const mesh = new THREE.Mesh(this.resources.trackGeometry(geometry), material);
      ghost.add(mesh);
    }
    const spotAngle = Math.PI / 7;
    ghost.position.set(
      Math.cos(spotAngle) * 30,
      RESIDENT_GROUND_Y,
      Math.sin(spotAngle) * 30,
    );
    ghost.rotation.y = spotAngle + Math.PI;
    const nameSprite = new THREE.Sprite(
      labelSpriteMaterial(
        (ctx) => {
          ctx.clearRect(0, 0, 320, 56);
          ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
          ctx.beginPath();
          ctx.roundRect(8, 8, 304, 40, 20);
          ctx.fill();
          ctx.strokeStyle = "rgba(226, 232, 240, 0.8)";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#e2e8f0";
          ctx.font = "bold 20px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("You're invisible — sign in", 160, 28, 288);
        },
        320,
        56,
        this.resources,
      ),
    );
    nameSprite.position.set(0, 2.35, 0);
    nameSprite.scale.set(6.8, 1.2, 1);
    ghost.add(nameSprite);
    this.group.add(ghost);
    this.ghost = ghost;
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    if (this.ghost) {
      this.ghost.position.y =
        RESIDENT_GROUND_Y + Math.sin(elapsedSeconds * 1.4) * 0.12;
      this.ghost.rotation.y += deltaSeconds * 0.25;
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
