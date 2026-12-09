const STORAGE_KEY = "gitropolis:sound-muted";
const MUSIC_SRC = "/audio/city-beats.m4a";
const MUSIC_VOLUME = 0.3;
const FADE_SECONDS = 2.5;

/**
 * Plain background music. No per-frame work, so the 3D scene stays smooth.
 * Browsers block audio until a click or key press, so it starts on the first one.
 */
export class AudioSystem {
  private audio: HTMLAudioElement | null = null;
  private muted = false;
  private disposed = false;
  private fadeTimer: number | null = null;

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
    window.removeEventListener("pointerdown", this.unlock);
    window.removeEventListener("keydown", this.unlock);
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
    void this.audio.play().then(() => this.fadeTo(MUSIC_VOLUME)).catch(() => {
      /* still blocked: the next click will try again */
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

  private handleVisibility = (): void => {
    if (!this.audio) return;
    if (document.hidden) this.audio.pause();
    else if (!this.muted) this.play();
  };

  dispose(): void {
    this.disposed = true;
    window.removeEventListener("pointerdown", this.unlock);
    window.removeEventListener("keydown", this.unlock);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
    this.audio?.pause();
    this.audio = null;
  }
}
