import * as THREE from "three";
import type { ResourceManager } from "@/game/core/ResourceManager";
import {
  DEFAULT_SNOW_VOLUME,
  clampFlakeCount,
  createSnowState,
  stepSnow,
  type Focus,
  type SnowState,
} from "./snowfall";

/** One Points object of falling snow that stays around the camera and wraps. */
export class FallingSnow {
  readonly points: THREE.Points;
  readonly state: SnowState;
  private attribute: THREE.BufferAttribute;

  constructor(resources: ResourceManager, requested: number, focus: Focus) {
    this.state = createSnowState(clampFlakeCount(requested), focus);
    const geometry = resources.trackGeometry(new THREE.BufferGeometry());
    this.attribute = new THREE.BufferAttribute(this.state.positions, 3);
    this.attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", this.attribute);
    const material = resources.trackMaterial(
      new THREE.PointsMaterial({
        color: "#ffffff",
        size: 0.55,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.points = new THREE.Points(geometry, material);
    this.points.name = "FallingSnow";
    // The flakes move with the camera, so the bounding sphere would always be wrong
    this.points.frustumCulled = false;
  }

  update(deltaSeconds: number, elapsedSeconds: number, focus: Focus, moving: boolean): void {
    stepSnow(this.state, deltaSeconds, elapsedSeconds, focus, moving, DEFAULT_SNOW_VOLUME);
    this.attribute.needsUpdate = true;
  }
}
