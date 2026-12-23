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

/** Soft round flake sprite as a tiny pure data texture (no canvas, so it also works outside a browser). */
function createFlakeTexture(resources: ResourceManager): THREE.DataTexture {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const alpha = Math.max(0, Math.min(1, (1 - d) * 2.2));
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return resources.trackTexture(texture);
}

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
        size: 0.32,
        sizeAttenuation: true,
        map: createFlakeTexture(resources),
        alphaTest: 0.05,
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
