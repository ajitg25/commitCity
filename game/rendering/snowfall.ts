import { SeededRandom } from "@/game/core/SeededRandom";

/** Hard limit on flakes, whatever the caller asks for. */
export const MAX_SNOW_FLAKES = 4000;

/** Size of the box of snow that follows the camera. */
export interface SnowVolume {
  width: number;
  height: number;
  depth: number;
}

export const DEFAULT_SNOW_VOLUME: SnowVolume = { width: 150, height: 90, depth: 150 };

export interface Focus {
  x: number;
  y: number;
  z: number;
}

export interface SnowState {
  count: number;
  /** x, y, z per flake, in world space. */
  positions: Float32Array;
  /** Fall speed per flake, in units per second. */
  speeds: Float32Array;
  /** Phase of the sideways sway per flake. */
  phases: Float32Array;
}

export function clampFlakeCount(requested: number): number {
  if (!Number.isFinite(requested)) return 0;
  return Math.max(0, Math.min(MAX_SNOW_FLAKES, Math.floor(requested)));
}

/** Wraps `value` into [center - size / 2, center + size / 2). */
export function wrapAround(value: number, center: number, size: number): number {
  const half = size / 2;
  const shifted = value - center + half;
  const wrapped = shifted - Math.floor(shifted / size) * size;
  const out = wrapped - half + center;
  // Float rounding can land exactly on the upper edge
  return out >= center + half ? center - half : out;
}

/** Scatters flakes evenly through the volume around `focus`. Uses its own seeded stream. */
export function createSnowState(
  requested: number,
  focus: Focus,
  seed: number | string = "falling-snow",
  volume: SnowVolume = DEFAULT_SNOW_VOLUME
): SnowState {
  const count = clampFlakeCount(requested);
  const rng = new SeededRandom(seed);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = focus.x + rng.range(-volume.width / 2, volume.width / 2);
    positions[i * 3 + 1] = focus.y + rng.range(-volume.height / 2, volume.height / 2);
    positions[i * 3 + 2] = focus.z + rng.range(-volume.depth / 2, volume.depth / 2);
    speeds[i] = rng.range(2.2, 4.4);
    phases[i] = rng.range(0, Math.PI * 2);
  }
  return { count, positions, speeds, phases };
}

/**
 * Moves every flake: it falls, sways gently sideways, and wraps to the opposite side of the
 * volume when it leaves it, so the box always stays centred on `focus`.
 * With `moving` false nothing falls or sways; flakes are still re-wrapped around the focus so
 * a still snowfall is visible wherever the camera goes.
 */
export function stepSnow(
  state: SnowState,
  deltaSeconds: number,
  elapsedSeconds: number,
  focus: Focus,
  moving: boolean,
  volume: SnowVolume = DEFAULT_SNOW_VOLUME
): void {
  const { positions, speeds, phases, count } = state;
  const dt = moving ? Math.max(0, deltaSeconds) : 0;
  for (let i = 0; i < count; i += 1) {
    const ix = i * 3;
    let x = positions[ix];
    let y = positions[ix + 1];
    let z = positions[ix + 2];
    if (dt > 0) {
      const phase = phases[i];
      x += (0.8 + Math.sin(elapsedSeconds * 0.55 + phase) * 0.9) * dt;
      z += Math.cos(elapsedSeconds * 0.42 + phase * 1.7) * 0.7 * dt;
      y -= speeds[i] * dt;
    }
    positions[ix] = wrapAround(x, focus.x, volume.width);
    positions[ix + 1] = wrapAround(y, focus.y, volume.height);
    positions[ix + 2] = wrapAround(z, focus.z, volume.depth);
  }
}
