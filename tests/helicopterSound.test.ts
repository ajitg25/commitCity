import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Minimal Web Audio stand-in that records what the helicopter sound does. */
function makeAudioStubs() {
  const gains: Array<{ gain: { value: number; setTargetAtTime: ReturnType<typeof vi.fn> } }> = [];
  const contexts: Array<{ state: string; suspend: ReturnType<typeof vi.fn>; resume: ReturnType<typeof vi.fn> }> = [];
  const node = () => {
    const n: Record<string, unknown> = {};
    n.connect = (next: unknown) => next;
    n.start = vi.fn();
    n.frequency = { value: 0 };
    return n;
  };
  class FakeContext {
    state = "running";
    currentTime = 0;
    sampleRate = 8000;
    destination = {};
    suspend = vi.fn(() => {
      this.state = "suspended";
      return Promise.resolve();
    });
    resume = vi.fn(() => {
      this.state = "running";
      return Promise.resolve();
    });
    close = vi.fn(() => Promise.resolve());
    constructor() {
      contexts.push(this);
    }
    createBuffer(_c: number, length: number) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource = node;
    createBiquadFilter = node;
    createOscillator = node;
    createGain() {
      const g = { ...node(), gain: { value: 0, setTargetAtTime: vi.fn() } };
      gains.push(g as never);
      return g;
    }
    createStereoPanner() {
      return { ...node(), pan: { setTargetAtTime: vi.fn() } };
    }
  }
  return { FakeContext, gains, contexts };
}

describe("helicopter sound", () => {
  const stubs = makeAudioStubs();
  const camera = new THREE.PerspectiveCamera();
  const heli = new THREE.Vector3(0, 0, 0);

  beforeEach(() => {
    vi.stubGlobal("window", {
      AudioContext: stubs.FakeContext,
      localStorage: { getItem: () => null, setItem: () => undefined },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      setInterval: () => 0,
      clearInterval: () => undefined,
    });
    vi.stubGlobal("document", { hidden: false, addEventListener: () => undefined, removeEventListener: () => undefined });
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
    stubs.gains.length = 0;
    stubs.contexts.length = 0;
  });
  afterEach(() => vi.unstubAllGlobals());

  async function load() {
    const { AudioSystem } = await import("@/game/systems/AudioSystem");
    return new AudioSystem();
  }

  it("makes no audio at all while the camera is far and nothing is hovered", async () => {
    const audio = await load();
    camera.position.set(0, 0, 300);
    audio.updateHelicopter(camera, heli, false);
    expect(stubs.contexts.length).toBe(0);
  });

  it("plays when the camera is close", async () => {
    const audio = await load();
    camera.position.set(0, 0, 15);
    audio.updateHelicopter(camera, heli, false);
    expect(stubs.contexts.length).toBe(1);
    const out = stubs.gains[stubs.gains.length - 1];
    expect(out.gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBeGreaterThan(0.3);
  });

  it("plays when hovered even from far away", async () => {
    const audio = await load();
    camera.position.set(0, 0, 300);
    audio.updateHelicopter(camera, heli, true);
    expect(stubs.contexts.length).toBe(1);
  });

  it("stays silent when the user has muted", async () => {
    const audio = await load();
    audio.setMuted(true);
    camera.position.set(0, 0, 10);
    audio.updateHelicopter(camera, heli, true);
    expect(stubs.contexts.length).toBe(0);
  });

  it("fades out when the camera leaves", async () => {
    const audio = await load();
    camera.position.set(0, 0, 15);
    audio.updateHelicopter(camera, heli, false);
    camera.position.set(0, 0, 300);
    audio.updateHelicopter(camera, heli, false);
    const out = stubs.gains[stubs.gains.length - 1];
    expect(out.gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBe(0);
  });
});
