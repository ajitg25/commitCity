import * as THREE from "three";

const STORAGE_KEY = "gitropolis:sound-muted";
const MUSIC_SRC = "/audio/city-beats.m4a";
const MUSIC_VOLUME = 0.3;
const FADE_SECONDS = 2.5;
/** Events browsers accept as permission to start sound. pointerup/touchend/click cover phones, where pointerdown does not count. */
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
/** Helicopter is heard when the camera is within this range of it, or when the pointer is over it. */
const HELI_NEAR = 25;
const HELI_FAR = 70;
const HELI_HOVER_LEVEL = 0.8;
const HELI_IDLE_SUSPEND_MS = 2000;

const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** What the aircraft on the city route sounds like. */
export type AircraftSound = "rotor" | "bells";

interface HelicopterVoice {
  ctx: AudioContext;
  out: GainNode;
  pan: StereoPannerNode;
}

/**
 * Plain background music. No per-frame work, so the 3D scene stays smooth.
 * Browsers block audio until a click or key press, so it starts on the first one.
 */
export class AudioSystem {
  private audio: HTMLAudioElement | null = null;
  private muted = false;
  private disposed = false;
  private fadeTimer: number | null = null;
  private heli: HelicopterVoice | null = null;
  private heliIdleSince = 0;
  private readonly heliOffset = new THREE.Vector3();
  private readonly cameraRight = new THREE.Vector3();

  constructor() {
    try {
      this.muted = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      this.muted = false;
    }
    for (const name of UNLOCK_EVENTS) window.addEventListener(name, this.unlock);
    document.addEventListener("visibilitychange", this.handleVisibility);
    // Try right away: some browsers allow sound on load (e.g. Chrome for frequent visitors).
    // If blocked, the first tap, click or key press starts it.
    this.play();
  }

  private removeUnlockListeners(): void {
    for (const name of UNLOCK_EVENTS) window.removeEventListener(name, this.unlock);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    } catch {
      /* private mode: keep it for this visit only */
    }
    if (muted) {
      this.fadeTo(0, () => this.audio?.pause());
    } else {
      this.unlock();
      this.play();
    }
  }

  private unlock = (): void => {
    if (this.disposed || this.muted) return;
    this.play();
  };

  private play(): void {
    if (this.disposed || this.muted || document.hidden) return;
    if (!this.audio) {
      const audio = new Audio(MUSIC_SRC);
      audio.loop = true;
      audio.volume = 0;
      this.audio = audio;
    }
    void this.audio
      .play()
      .then(() => {
        // Only stop listening once the music is really playing
        this.removeUnlockListeners();
        this.fadeTo(MUSIC_VOLUME);
      })
      .catch(() => {
        /* still blocked: the unlock listeners stay, so the next tap or key press tries again */
      });
  }

  private fadeTo(target: number, done?: () => void): void {
    const audio = this.audio;
    if (!audio) return;
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
    const from = audio.volume;
    const start = performance.now();
    // Based on elapsed time, so a busy frame loop can't stall the fade
    this.fadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / (FADE_SECONDS * 1000));
      audio.volume = from + (target - from) * t;
      if (t >= 1) {
        if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        done?.();
      }
    }, 100);
  }

  /**
   * Rotor sound, only while the camera is close to the helicopter or the pointer is over it.
   * Made in code (no sound file). Costs one distance check per frame; the audio graph is idle
   * and suspended the rest of the time.
   */
  updateHelicopter(camera: THREE.PerspectiveCamera, position: THREE.Vector3, hovered: boolean, sound: AircraftSound = "rotor"): void {
    if (this.disposed) return;
    this.heliOffset.subVectors(position, camera.position);
    const distance = this.heliOffset.length();
    let level = 1 - smooth(HELI_NEAR, HELI_FAR, distance);
    if (hovered) level = Math.max(level, HELI_HOVER_LEVEL);
    if (this.muted || document.hidden) level = 0;

    if (level < 0.01) {
      if (!this.heli) return;
      this.heli.out.gain.setTargetAtTime(0, this.heli.ctx.currentTime, 0.2);
      const now = performance.now();
      if (this.heliIdleSince === 0) this.heliIdleSince = now;
      else if (now - this.heliIdleSince > HELI_IDLE_SUSPEND_MS && this.heli.ctx.state === "running") {
        void this.heli.ctx.suspend();
      }
      return;
    }
    this.heliIdleSince = 0;
    if (typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;

    const voice = this.heli ?? (sound === "bells" ? this.buildBells() : this.buildHelicopter());
    if (!voice) return;
    if (voice.ctx.state === "suspended") void voice.ctx.resume();

    camera.updateMatrixWorld();
    this.cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
    const side = distance > 0.001 ? this.cameraRight.dot(this.heliOffset) / distance : 0;
    const t = voice.ctx.currentTime;
    voice.out.gain.setTargetAtTime(level * 0.55, t, 0.25);
    voice.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, side)), t, 0.1);
  }

  private buildHelicopter(): HelicopterVoice | null {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();

    // Soft low noise (the air being chopped)
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      last = (last + 0.05 * (Math.random() * 2 - 1)) / 1.05;
      data[i] = last * 3;
    }
    const fade = Math.floor(ctx.sampleRate * 0.1);
    for (let i = 0; i < fade; i += 1) {
      const k = i / fade;
      data[i] = data[i] * k + data[length - fade + i] * (1 - k);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.loopEnd = (length - fade) / ctx.sampleRate;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 520;
    const noiseAmp = ctx.createGain();
    noiseAmp.gain.value = 0.5;

    // Low thump
    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.value = 64;
    const thumpAmp = ctx.createGain();
    thumpAmp.gain.value = 0.3;

    // Blade beat: both layers pulse about 11 times a second
    const beat = ctx.createOscillator();
    beat.frequency.value = 11;
    const beatNoise = ctx.createGain();
    beatNoise.gain.value = 0.5;
    const beatThump = ctx.createGain();
    beatThump.gain.value = 0.3;
    beat.connect(beatNoise).connect(noiseAmp.gain);
    beat.connect(beatThump).connect(thumpAmp.gain);

    const out = ctx.createGain();
    out.gain.value = 0;
    const pan = ctx.createStereoPanner();
    noise.connect(lowpass).connect(noiseAmp).connect(out);
    thump.connect(thumpAmp).connect(out);
    out.connect(pan).connect(ctx.destination);
    noise.start();
    thump.start();
    beat.start();

    this.heli = { ctx, out, pan };
    return this.heli;
  }

  /** Sleigh bells: a two-second loop of soft jingles in a trotting rhythm, made in code. */
  private buildBells(): HelicopterVoice | null {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    const rate = ctx.sampleRate;
    const length = rate * 2;
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    const partials = [2637, 3520, 4186, 5274, 6645];
    for (let hit = 0; hit < 8; hit += 1) {
      const start = Math.floor((hit / 8) * length);
      const loud = hit % 2 === 0 ? 0.075 : 0.045;
      partials.forEach((frequency, k) => {
        const detune = 1 + ((hit * 7 + k * 3) % 5) * 0.006;
        const decay = 9 + k * 3;
        for (let i = 0; i < rate * 0.6; i += 1) {
          const time = i / rate;
          // Wraps round the loop, so the last jingle rings into the first
          data[(start + i) % length] += loud * Math.min(1, time * 400) * Math.exp(-time * decay) * Math.sin(2 * Math.PI * frequency * detune * time);
        }
      });
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const out = ctx.createGain();
    out.gain.value = 0;
    const pan = ctx.createStereoPanner();
    source.connect(out).connect(pan).connect(ctx.destination);
    source.start();

    this.heli = { ctx, out, pan };
    return this.heli;
  }

  private handleVisibility = (): void => {
    if (!this.audio) return;
    if (document.hidden) this.audio.pause();
    else if (!this.muted) this.play();
  };

  dispose(): void {
    this.disposed = true;
    this.removeUnlockListeners();
    document.removeEventListener("visibilitychange", this.handleVisibility);
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
    this.audio?.pause();
    this.audio = null;
    if (this.heli) void this.heli.ctx.close();
    this.heli = null;
  }
}
