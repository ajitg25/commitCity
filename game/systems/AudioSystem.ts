import * as THREE from "three";
import type { CityWorldData } from "@/types/game";

const STORAGE_KEY = "gitropolis:sound-muted";
const MASTER_VOLUME = 0.8;
const TREE_CELL = 30;
const TREE_RADIUS = 70;
const TOWER_RADIUS = 110;

const FILES = {
  birds: "/audio/birds.ogg",
  outdoor: "/audio/outdoor.ogg",
  traffic: "/audio/city-traffic.ogg",
  fountain: "/audio/fountain.ogg",
  blimp: "/audio/blimp-hum.ogg",
} as const;
type SoundName = keyof typeof FILES;

const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** A looping source that can sit in the world (panned and faded by distance). */
interface SpatialVoice {
  panner: PannerNode;
  gain: GainNode;
  object: THREE.Object3D | null;
  staticPosition: THREE.Vector3 | null;
  volume: number;
}

/**
 * Soundscape that follows the camera: nature when low near trees, city hum at
 * mid height, wind high up, plus positional loops for the fountain and blimp.
 * Browsers block audio until a click or key press, so nothing starts before that.
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<SoundName, AudioBuffer>();
  private layers: Partial<Record<"nature" | "city" | "wind", GainNode>> = {};
  private voices: SpatialVoice[] = [];
  private muted = false;
  private started = false;
  private disposed = false;
  private worldReady = false;

  private treeGrid = new Map<string, number>();
  private towerPositions: { x: number; z: number }[] = [];
  private fountainPositions: THREE.Vector3[] = [];
  private blimp: THREE.Object3D | null = null;
  private readonly forward = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();

  constructor() {
    try {
      this.muted = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      this.muted = false;
    }
    window.addEventListener("pointerdown", this.unlock);
    window.addEventListener("keydown", this.unlock);
    document.addEventListener("visibilitychange", this.handleVisibility);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    } catch {
      /* private mode: just keep it for this visit */
    }
    if (!muted) this.unlock();
    this.applyMaster();
  }

  setWorld(world: CityWorldData, blimp: THREE.Object3D | null): void {
    this.treeGrid.clear();
    for (const tree of world.trees) {
      const key = `${Math.floor(tree.x / TREE_CELL)},${Math.floor(tree.z / TREE_CELL)}`;
      this.treeGrid.set(key, (this.treeGrid.get(key) ?? 0) + 1);
    }
    this.towerPositions = world.towers.map((t) => ({ x: t.worldX, z: t.worldZ }));
    this.fountainPositions = world.blocks
      .filter((b) => b.isPublicSquare)
      .map((b) => new THREE.Vector3(b.x, 1, b.z));
    this.blimp = blimp;
    this.worldReady = true;
    if (this.started) this.buildVoices();
  }

  private unlock = (): void => {
    if (this.started || this.disposed || this.muted) return;
    this.started = true;
    window.removeEventListener("pointerdown", this.unlock);
    window.removeEventListener("keydown", this.unlock);
    void this.start();
  };

  private handleVisibility = (): void => {
    if (!this.ctx) return;
    if (document.hidden) void this.ctx.suspend();
    else if (!this.muted) void this.ctx.resume();
  };

  private async start(): Promise<void> {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.master = master;

    await Promise.all(
      (Object.keys(FILES) as SoundName[]).map(async (name) => {
        try {
          const res = await fetch(FILES[name]);
          const data = await res.arrayBuffer();
          this.buffers.set(name, await ctx.decodeAudioData(data));
        } catch {
          /* a missing file just means that layer stays silent */
        }
      })
    );
    if (this.disposed) return;

    const layer = (name: "nature" | "city" | "wind") => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      this.layers[name] = g;
      return g;
    };
    this.loop("birds", layer("nature"), 0.7);
    this.loop("outdoor", this.layers.nature!, 0.5);
    this.loop("traffic", layer("city"), 0.8);
    this.buildWind(layer("wind"));
    if (this.worldReady) this.buildVoices();
    this.applyMaster();
  }

  private loop(name: SoundName, out: AudioNode, volume: number): AudioBufferSourceNode | null {
    const buffer = this.buffers.get(name);
    if (!this.ctx || !buffer) return null;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    // start each loop at a random point so two loops never line up
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(out);
    source.start(0, Math.random() * buffer.duration);
    return source;
  }

  /** Wind: looped white noise through a slow-moving low-pass filter. */
  private buildWind(out: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      // brown-ish noise: soft and low, less hissy than white noise
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
      data[i] = last * 3.2;
    }
    // cross-fade the loop seam
    const fade = Math.floor(ctx.sampleRate * 0.25);
    for (let i = 0; i < fade; i += 1) {
      const t = i / fade;
      data[i] = data[i] * t + data[length - fade + i] * (1 - t);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = (length - fade) / ctx.sampleRate;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    const sway = ctx.createOscillator();
    const swayDepth = ctx.createGain();
    sway.frequency.value = 0.12;
    swayDepth.gain.value = 350;
    sway.connect(swayDepth).connect(filter.frequency);
    sway.start();
    source.connect(filter).connect(out);
    source.start();
  }

  private buildVoices(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    for (const voice of this.voices) voice.panner.disconnect();
    this.voices = [];

    const add = (name: SoundName, volume: number, object: THREE.Object3D | null, position: THREE.Vector3 | null, refDistance: number) => {
      const buffer = this.buffers.get(name);
      if (!buffer) return;
      const panner = ctx.createPanner();
      panner.panningModel = "equalpower";
      panner.distanceModel = "inverse";
      panner.refDistance = refDistance;
      panner.maxDistance = 600;
      panner.rolloffFactor = 1.6;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(panner).connect(master);
      source.start(0, Math.random() * buffer.duration);
      this.voices.push({ panner, gain, object, staticPosition: position, volume });
    };

    for (const position of this.fountainPositions) add("fountain", 1.6, null, position, 14);
    if (this.blimp) add("blimp", 0.9, this.blimp, null, 20);
  }

  private applyMaster(): void {
    if (!this.ctx || !this.master) return;
    const target = this.muted ? 0 : MASTER_VOLUME;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
    if (!this.muted && this.ctx.state === "suspended" && !document.hidden) void this.ctx.resume();
  }

  /** Call every frame with the camera. */
  update(camera: THREE.PerspectiveCamera): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== "running") return;
    const { x, y, z } = camera.position;

    // How many trees and towers are close to the camera (cheap grid lookup)
    let trees = 0;
    const cx = Math.floor(x / TREE_CELL);
    const cz = Math.floor(z / TREE_CELL);
    const reach = Math.ceil(TREE_RADIUS / TREE_CELL);
    for (let dx = -reach; dx <= reach; dx += 1) {
      for (let dz = -reach; dz <= reach; dz += 1) {
        trees += this.treeGrid.get(`${cx + dx},${cz + dz}`) ?? 0;
      }
    }
    let towers = 0;
    for (const t of this.towerPositions) {
      if (Math.hypot(t.x - x, t.z - z) < TOWER_RADIUS) towers += 1;
    }

    const low = 1 - smooth(35, 95, y);
    const nature = Math.min(1, low * smooth(2, 30, trees) * 0.9 + low * 0.12);
    const city = smooth(8, 45, y) * (1 - smooth(260, 380, y) * 0.6) * (0.25 + 0.75 * smooth(0, 14, towers)) * 0.8;
    const wind = smooth(110, 240, y) * 0.9 + 0.05;

    const t = ctx.currentTime;
    this.layers.nature?.gain.setTargetAtTime(nature, t, 0.6);
    this.layers.city?.gain.setTargetAtTime(city, t, 0.6);
    this.layers.wind?.gain.setTargetAtTime(wind, t, 0.8);

    // Listener follows the camera so panning matches what's on screen
    const listener = ctx.listener;
    camera.getWorldDirection(this.forward);
    if (listener.positionX) {
      listener.positionX.value = x;
      listener.positionY.value = y;
      listener.positionZ.value = z;
      listener.forwardX.value = this.forward.x;
      listener.forwardY.value = this.forward.y;
      listener.forwardZ.value = this.forward.z;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    }
    for (const voice of this.voices) {
      const p = voice.object ? voice.object.getWorldPosition(this.tmp) : voice.staticPosition;
      if (!p) continue;
      voice.panner.positionX.value = p.x;
      voice.panner.positionY.value = p.y;
      voice.panner.positionZ.value = p.z;
    }
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener("pointerdown", this.unlock);
    window.removeEventListener("keydown", this.unlock);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
