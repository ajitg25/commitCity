import * as THREE from "three";
import {
  REINDEER_HIPS,
  REINDEER_NOSE,
  REIN_HAND,
  REIN_HARNESS,
  createReindeerBodyGeometry,
  createReindeerLegsGeometry,
  createSleighGeometry,
  sleighLightPositions,
} from "@/game/assets/sleighModels";
import type { ResourceManager } from "@/game/core/ResourceManager";
import type { CityAircraft } from "@/game/entities/CityHelicopter";
import { buildFlightRoute, routePositionAt, type FlightRoute } from "@/game/entities/flightRoute";
import { createGlow, registerGlow } from "@/game/rendering/festiveGlow";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import type { CityWorldData } from "@/types/game";

const SCALE = 1.7;
/** World units per second. */
const SPEED = 12;
/** Half the length over which the direction of travel is measured. */
const LOOK = 1.2;
const PAIR_OFFSET = 0.62;
/** How far ahead of the sleigh each row flies (model units): four pairs, then Rudolph. */
const ROWS = [4.4, 6.9, 9.4, 11.9];
const LEAD_ROW = 14.4;
/** Gallop, in radians per second. */
const GALLOP = 9;

export const SPARKLES = 80;
const SPARKLE_GAP = 0.5;
const SPARKLE_COLORS = ["#ffd36b", "#fff3cf", "#ffb347"];

export interface ReindeerSlot {
  ahead: number;
  side: number;
}

/** Eight reindeer in pairs and Rudolph alone at the front (last in the list). */
export const REINDEER_TEAM: readonly ReindeerSlot[] = [
  ...ROWS.flatMap((ahead) => [-1, 1].map((s) => ({ ahead, side: s * PAIR_OFFSET }))),
  { ahead: LEAD_ROW, side: 0 },
];

/** Fixed pseudo-random value in [0, 1) for a sparkle, so the trail needs no random stream. */
const scatter = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Santa's sleigh, flying the helicopter's route in the Christmas theme. Every reindeer follows
 * the route at its own place, so the team bends through turns. The team is three instanced
 * meshes; the reins are two lines, and the lights and sparkles are Points.
 */
export class SantaSleigh implements CityAircraft {
  readonly group = new THREE.Group();
  private readonly route: FlightRoute;
  private readonly sleigh = new THREE.Group();
  private readonly bodies: THREE.InstancedMesh;
  private readonly frontLegs: THREE.InstancedMesh;
  private readonly backLegs: THREE.InstancedMesh;
  private readonly nose = new THREE.Group();
  private readonly reins: THREE.BufferAttribute[] = [];
  private readonly sparkles: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly hitArea: THREE.Mesh;

  private readonly behind = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly position = new THREE.Vector3();
  private readonly pose = new THREE.Object3D();
  private readonly leg = new THREE.Object3D();
  private readonly matrix = new THREE.Matrix4();
  private readonly point = new THREE.Vector3();

  constructor(worldData: CityWorldData, materials: CityMaterialSet, resources: ResourceManager) {
    this.group.name = "SantaSleigh";
    this.route = buildFlightRoute(worldData);
    this.pose.rotation.order = "YZX";
    this.sleigh.rotation.order = "YZX";
    this.sleigh.scale.setScalar(SCALE);
    this.group.add(this.sleigh);

    const paint = resources.trackMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide, emissive: "#4a3626", emissiveIntensity: 0.5 }));
    const body = new THREE.Mesh(resources.trackGeometry(createSleighGeometry()), paint);
    body.name = "SleighBody";
    this.sleigh.add(body);

    const team = (name: string, geometry: THREE.BufferGeometry): THREE.InstancedMesh => {
      const mesh = new THREE.InstancedMesh(resources.trackGeometry(geometry), paint, REINDEER_TEAM.length);
      mesh.name = name;
      // The team moves every frame, so a cached bounding sphere would be wrong
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.bodies = team("Reindeer", createReindeerBodyGeometry());
    const legs = createReindeerLegsGeometry();
    this.frontLegs = team("ReindeerFrontLegs", legs);
    this.backLegs = team("ReindeerBackLegs", legs);

    // Rudolph's nose
    const noseBall = new THREE.Mesh(
      resources.trackGeometry(new THREE.SphereGeometry(0.1 * SCALE, 10, 8)),
      resources.trackMaterial(new THREE.MeshBasicMaterial({ color: "#ff2a1f", toneMapped: false }))
    );
    this.nose.name = "RudolphNose";
    const glow = (name: string, positions: THREE.Vector3[], colors: string[], size: number, minPixels: number) => {
      const points = createGlow({ name, positions, colors: colors.map((c) => new THREE.Color(c)), size, minPixels }, resources);
      points.frustumCulled = false;
      registerGlow(points.material, materials, resources);
      return points;
    };
    this.nose.add(noseBall, glow("RudolphNoseGlow", [new THREE.Vector3()], ["#ff2a1f"], 2.2, 8));
    this.group.add(this.nose);

    const lights = sleighLightPositions();
    this.sleigh.add(glow("SleighLights", lights, lights.map(() => "#ffc65c"), 1, 3));

    const trail = Array.from({ length: SPARKLES }, () => new THREE.Vector3());
    this.sparkles = glow("SleighSparkles", trail, trail.map((_, i) => SPARKLE_COLORS[i % SPARKLE_COLORS.length]), 0.9, 3);
    this.group.add(this.sparkles);

    const leather = resources.trackMaterial(new THREE.LineBasicMaterial({ color: "#d9a441" }));
    for (let side = 0; side < 2; side += 1) {
      const geometry = resources.trackGeometry(new THREE.BufferGeometry());
      const attribute = new THREE.BufferAttribute(new Float32Array((ROWS.length + 2) * 3), 3);
      geometry.setAttribute("position", attribute);
      const line = new THREE.Line(geometry, leather);
      line.name = "SleighReins";
      line.frustumCulled = false;
      this.reins.push(attribute);
      this.group.add(line);
    }

    // Invisible hover target around the sleigh, for the bells
    this.hitArea = new THREE.Mesh(
      resources.trackGeometry(new THREE.BoxGeometry(5, 4, 3)),
      resources.trackMaterial(new THREE.MeshBasicMaterial())
    );
    this.hitArea.position.y = 1;
    this.hitArea.visible = false;
    this.sleigh.add(this.hitArea);

    this.update(0, 0);
  }

  getPickableMeshes(): THREE.Object3D[] {
    return [this.hitArea];
  }

  /** Places `target` on the route at `distance`, relative to the group, facing along the path. */
  private place(target: THREE.Object3D, distance: number, side: number, lift: number): void {
    routePositionAt(this.route, distance - LOOK, this.behind);
    routePositionAt(this.route, distance + LOOK, this.ahead);
    routePositionAt(this.route, distance, this.position);
    const dx = this.ahead.x - this.behind.x;
    const dz = this.ahead.z - this.behind.z;
    const flat = Math.max(Math.hypot(dx, dz), 1e-4);
    target.position.set(
      this.position.x - (dz / flat) * side,
      this.position.y + lift,
      this.position.z + (dx / flat) * side
    );
    target.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(this.ahead.y - this.behind.y, flat));
  }

  update(_deltaSeconds: number, elapsedSeconds: number): void {
    const travelled = elapsedSeconds * SPEED;
    this.place(this.sleigh, travelled, 0, Math.sin(elapsedSeconds * 1.3) * 0.25);
    // The group carries the sleigh's position (the sound follows it); everything else is relative to it
    this.group.position.copy(this.sleigh.position);
    this.sleigh.position.set(0, 0, 0);
    this.sleigh.rotation.x = Math.sin(elapsedSeconds * 0.9) * 0.04;
    this.sleigh.updateMatrix();

    for (const [i, s] of [1, -1].entries()) {
      this.point.set(REIN_HAND[0], REIN_HAND[1], REIN_HAND[2] * s).applyMatrix4(this.sleigh.matrix);
      this.reins[i].setXYZ(0, this.point.x, this.point.y, this.point.z);
    }

    REINDEER_TEAM.forEach((slot, i) => {
      const phase = elapsedSeconds * GALLOP - slot.ahead * 0.35 + (slot.side > 0 ? 0.6 : 0);
      this.place(this.pose, travelled + slot.ahead * SCALE, slot.side * SCALE, SCALE * 0.55 + Math.sin(phase) * 0.14);
      this.pose.position.sub(this.group.position);
      this.pose.rotation.z += Math.cos(phase) * 0.07;
      this.pose.scale.setScalar(SCALE);
      this.pose.updateMatrix();
      this.bodies.setMatrixAt(i, this.pose.matrix);
      this.swing(this.frontLegs, i, REINDEER_HIPS.front, 0.25 + Math.sin(phase) * 0.75);
      this.swing(this.backLegs, i, REINDEER_HIPS.back, -0.25 - Math.sin(phase + 0.5) * 0.7);

      const lead = i === REINDEER_TEAM.length - 1;
      const row = Math.floor(i / 2) + 1;
      for (const [side, s] of [1, -1].entries()) {
        if (!lead && Math.sign(slot.side) !== s) continue;
        this.point.set(REIN_HARNESS[0], REIN_HARNESS[1], REIN_HARNESS[2] * s).applyMatrix4(this.pose.matrix);
        this.reins[side].setXYZ(row, this.point.x, this.point.y, this.point.z);
      }
      if (lead) this.nose.position.set(...REINDEER_NOSE).applyMatrix4(this.pose.matrix);
    });
    for (const mesh of [this.bodies, this.frontLegs, this.backLegs]) mesh.instanceMatrix.needsUpdate = true;
    for (const rein of this.reins) rein.needsUpdate = true;

    this.updateSparkles(travelled, elapsedSeconds);
  }

  private swing(mesh: THREE.InstancedMesh, index: number, hipX: number, angle: number): void {
    this.leg.position.set(hipX, REINDEER_HIPS.y, 0);
    this.leg.rotation.z = angle;
    this.leg.updateMatrix();
    mesh.setMatrixAt(index, this.matrix.multiplyMatrices(this.pose.matrix, this.leg.matrix));
  }

  /** Sparkles stay where the sleigh dropped them, then drift down, spread and fade. */
  private updateSparkles(travelled: number, elapsedSeconds: number): void {
    const position = this.sparkles.geometry.getAttribute("position") as THREE.BufferAttribute;
    const fade = this.sparkles.geometry.getAttribute("glowFade") as THREE.BufferAttribute;
    const newest = Math.floor((travelled - 1.6 * SCALE) / SPARKLE_GAP);
    for (let k = 0; k < SPARKLES; k += 1) {
      const id = newest - k;
      const slot = ((id % SPARKLES) + SPARKLES) % SPARKLES;
      const distance = id * SPARKLE_GAP;
      const age = Math.min(1, Math.max(0, (travelled - 1.6 * SCALE - distance) / (SPARKLES * SPARKLE_GAP)));
      const spread = 0.5 + age * 1.6;
      routePositionAt(this.route, distance, this.point).sub(this.group.position);
      position.setXYZ(
        slot,
        this.point.x + (scatter(slot) - 0.5) * 2 * spread,
        this.point.y + 0.2 + (scatter(slot + 200) - 0.5) * 1.6 * spread - age * age * 5,
        this.point.z + (scatter(slot + 400) - 0.5) * 2 * spread
      );
      const twinkle = 0.65 + 0.35 * Math.sin(elapsedSeconds * 8 + scatter(slot + 600) * 40);
      fade.setX(slot, (1 - age) * (1 - age) * twinkle);
    }
    position.needsUpdate = true;
    fade.needsUpdate = true;
  }
}
