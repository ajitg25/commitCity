import * as THREE from "three";
import { GAME_CONFIG } from "@/config/game";
import { CameraManager } from "@/game/core/CameraManager";
import { SceneManager } from "@/game/core/SceneManager";
import { AudioSystem } from "@/game/systems/AudioSystem";
import { InteractionSystem } from "@/game/systems/InteractionSystem";
import { LightingSystem } from "@/game/systems/LightingSystem";
import { World } from "@/game/world/World";
import type { TowerData } from "@/types/developer";
import type { LocalAvatarConfig, ResidentAvatar } from "@/types/resident";
import type {
  CameraMode,
  CameraTelemetry,
  CityWorldData,
  HoveredPerkInfo,
  HoveredResidentInfo,
  HoveredTowerInfo,
  TimeOfDayMode,
} from "@/types/game";

export interface GameCallbacks {
  onTowerSelect?: (tower: TowerData | null) => void;
  onTowerHover?: (info: HoveredTowerInfo | null) => void;
  onResidentSelect?: (resident: ResidentAvatar | null) => void;
  onResidentHover?: (info: HoveredResidentInfo | null) => void;
  onPerkHover?: (info: HoveredPerkInfo | null) => void;
  onTimeOfDayChange?: (timeOfDay: number) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onTelemetry?: (telemetry: CameraTelemetry) => void;
}

const TIME_MODE_VALUES: Record<Exclude<TimeOfDayMode, "cycle">, number> = {
  day: 0.46,
  sunset: 0.74,
  night: 0.96,
};

/**
 * Main Gitropolis 3D game engine coordinator.
 * Completely independent of React rendering; mounts into a DOM element and
 * communicates with UI HUD layers via clean callbacks.
 */
export class Game {
  private container: HTMLElement;
  private sceneManager: SceneManager;
  private cameraManager: CameraManager;
  private lightingSystem: LightingSystem;
  private interactionSystem: InteractionSystem;
  private audioSystem = new AudioSystem();
  private helicopterHovered = false;
  private activeWorld: World | null = null;
  private callbacks: GameCallbacks;

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;
  private telemetryAccumulator = 0;

  private timeMode: TimeOfDayMode = GAME_CONFIG.initialTimeMode;
  private timeOfDay: number = GAME_CONFIG.initialTimeOfDay;
  private disposed = false;
  /** Latest avatar roster, reapplied after every world (re)load. */
  private residents: { list: ResidentAvatar[]; viewerUsername: string | null } = {
    list: [],
    viewerUsername: null,
  };
  /** Local viewer avatar config (guests included), reapplied on world loads. */
  private viewerAvatar: LocalAvatarConfig | null = null;

  constructor(
    container: HTMLElement,
    initialWorld: CityWorldData,
    callbacks: GameCallbacks = {}
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.sceneManager = new SceneManager(container);
    const aspect =
      (container.clientWidth || 1) / Math.max(1, container.clientHeight || 1);

    this.cameraManager = new CameraManager(
      this.sceneManager.renderer.domElement,
      aspect,
      initialWorld.worldSize,
      (mode) => this.callbacks.onCameraModeChange?.(mode)
    );

    this.lightingSystem = new LightingSystem(
      this.sceneManager.scene,
      initialWorld.worldSize
    );

    this.interactionSystem = new InteractionSystem(
      this.sceneManager.renderer.domElement,
      this.cameraManager.camera,
      {
        onTowerHover: (info) => this.callbacks.onTowerHover?.(info),
        onPerkHover: (info) => this.callbacks.onPerkHover?.(info),
        onHelicopterHover: (over) => {
          this.helicopterHovered = over;
        },
        onResidentHover: (info) => this.callbacks.onResidentHover?.(info),
        onResidentSelect: (resident) => {
          if (!resident) this.callbacks.onResidentSelect?.(null);
          else this.callbacks.onResidentSelect?.(resident);
        },
        onTowerSelect: (tower) => {
          if (tower) {
            this.cameraManager.focusOnTower(tower);
          }
          this.callbacks.onTowerSelect?.(tower);
        },
      }
    );

    this.loadWorld(initialWorld);

    this.resizeObserver = new ResizeObserver(() => {
      const { width, height } = this.sceneManager.resize();
      this.cameraManager.resize(width, height);
    });
    this.resizeObserver.observe(container);

    window.addEventListener("keydown", this.handleGlobalShortcut);
    this.startLoop();
  }

  private handleGlobalShortcut = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    // Leave browser shortcuts alone (Cmd+R reload, Cmd+F find, Cmd+T new tab, ...)
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key.toLowerCase();
    if (event.key === "Escape") {
      this.selectTower(null, false);
      this.callbacks.onResidentSelect?.(null);
      if (this.cameraManager.getMode() !== "orbit") {
        this.setCameraMode("orbit");
      }
    } else if (key === "r") {
      this.resetCamera();
    } else if (key === "f") {
      const next = this.cameraManager.getMode() === "fly" ? "orbit" : "fly";
      this.setCameraMode(next);
    } else if (key === "t") {
      const next = this.cameraManager.getMode() === "tour" ? "orbit" : "tour";
      this.setCameraMode(next);
    } else if (key === "g") {
      const next = this.cameraManager.getMode() === "walk" ? "orbit" : "walk";
      this.setCameraMode(next);
    }
  };

  loadWorld(worldData: CityWorldData): void {
    if (this.activeWorld) {
      this.sceneManager.scene.remove(this.activeWorld.root);
      this.activeWorld.dispose();
      this.activeWorld = null;
    }

    const nextWorld = new World(worldData);
    this.activeWorld = nextWorld;
    this.sceneManager.scene.add(nextWorld.root);
    this.interactionSystem.setTowerRenderer(nextWorld.towerRenderer);
    this.interactionSystem.setFounderBlimp(nextWorld.founderBlimp);
    this.interactionSystem.setCityHelicopter(nextWorld.cityHelicopter);
    this.interactionSystem.setResidentSystem(nextWorld.residents);
    nextWorld.residents.setResidents(
      this.residents.list,
      this.residents.viewerUsername,
    );
    nextWorld.residents.setViewerAvatar(this.viewerAvatar);
    if (this.viewerAvatar) {
      const spawn = nextWorld.residents.getViewerSpawn();
      this.cameraManager.setWalkSpawn(spawn.x, spawn.z, spawn.heading);
    }
    this.cameraManager.setWorldSize(worldData.worldSize);
    this.cameraManager.configureTourFromWorld(worldData.worldSize, worldData.towers);
    this.cameraManager.resetOverview();

    this.lightingSystem.applyTimeOfDay(
      this.timeOfDay,
      this.sceneManager.scene,
      nextWorld.materials,
      nextWorld.environment
    );
  }

  selectTower(tower: TowerData | null, moveCamera = true): void {
    if (this.activeWorld) {
      this.activeWorld.towerRenderer.setSelectedTower(tower);
    }
    if (tower && moveCamera) {
      this.cameraManager.focusOnTower(tower);
    }
    this.callbacks.onTowerSelect?.(tower);
  }

  /** Renders the signed-in resident roster; a null viewer shows the ghost. */
  setResidents(list: ResidentAvatar[], viewerUsername: string | null): void {
    this.residents = { list, viewerUsername };
    this.activeWorld?.residents.setResidents(list, viewerUsername);
  }

  /**
   * Sets the visitor's own avatar (works without GitHub login). Passing null
   * turns them back into the translucent ghost.
   */
  setViewerAvatar(config: LocalAvatarConfig | null): void {
    this.viewerAvatar = config;
    this.activeWorld?.residents.setViewerAvatar(config);
    if (config && this.activeWorld) {
      // Warp the walk camera to spawn right behind the avatar so the player
      // can see themselves immediately when they enter walk mode.
      const spawn = this.activeWorld.residents.getViewerSpawn();
      this.cameraManager.setWalkSpawn(spawn.x, spawn.z, spawn.heading);
    }
  }

  /** Street-walk touch thrusters for phones. */
  setTouchWalkInput(input: { forward?: number; turn?: number }): void {
    this.cameraManager.setTouchWalkInput(input);
  }

  /**
   * Enters walk mode, warping the camera to the viewer's avatar spawn so they
   * see themselves immediately. If no avatar is set yet, just enters walk mode.
   */
  walkAsAvatar(): void {
    if (this.viewerAvatar && this.activeWorld) {
      const spawn = this.activeWorld.residents.getViewerSpawn();
      this.cameraManager.setWalkSpawn(spawn.x, spawn.z, spawn.heading);
    }
    this.setCameraMode("walk");
  }

  focusDistrict(centerX: number, centerZ: number): void {
    this.cameraManager.focusOnDistrict(centerX, centerZ);
  }

  setCameraMode(mode: CameraMode): void {
    this.cameraManager.setMode(mode);
  }

  setTouchFlightInput(input: {
    forward?: number;
    right?: number;
    vertical?: number;
  }): void {
    this.cameraManager.setTouchFlightInput(input);
  }

  resetCamera(): void {
    this.cameraManager.resetOverview();
  }

  zoomIn(): void {
    this.cameraManager.zoomStep(0.82);
  }

  zoomOut(): void {
    this.cameraManager.zoomStep(1.22);
  }

  isSoundMuted(): boolean {
    return this.audioSystem.isMuted();
  }

  setSoundMuted(muted: boolean): void {
    this.audioSystem.setMuted(muted);
  }

  setTimeMode(mode: TimeOfDayMode): void {
    this.timeMode = mode;
    if (mode !== "cycle") {
      this.timeOfDay = TIME_MODE_VALUES[mode];
      if (this.activeWorld) {
        this.lightingSystem.applyTimeOfDay(
          this.timeOfDay,
          this.sceneManager.scene,
          this.activeWorld.materials,
          this.activeWorld.environment
        );
      }
      this.callbacks.onTimeOfDayChange?.(this.timeOfDay);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const delta = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      if (this.timeMode === "cycle" && this.activeWorld) {
        this.timeOfDay =
          (this.timeOfDay + delta / GAME_CONFIG.dayCycleDurationSeconds) % 1;
        this.lightingSystem.applyTimeOfDay(
          this.timeOfDay,
          this.sceneManager.scene,
          this.activeWorld.materials,
          this.activeWorld.environment
        );
      }

      this.activeWorld?.update(delta, elapsed);
      this.cameraManager.update(delta);
      if (this.activeWorld && this.cameraManager.getMode() === "walk") {
        this.activeWorld.residents.applyViewerWalk(
          this.cameraManager.getWalkState(),
        );
      }
      if (this.activeWorld) {
        this.audioSystem.updateHelicopter(
          this.cameraManager.camera,
          this.activeWorld.cityHelicopter.group.position,
          this.helicopterHovered
        );
      }
      this.sceneManager.render(this.cameraManager.camera);

      this.telemetryAccumulator += delta;
      if (this.telemetryAccumulator >= 0.08) {
        this.telemetryAccumulator = 0;
        this.callbacks.onTelemetry?.(this.cameraManager.getTelemetry());
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener("keydown", this.handleGlobalShortcut);
    this.resizeObserver.disconnect();
    this.interactionSystem.dispose();
    this.audioSystem.dispose();
    this.cameraManager.dispose();
    if (this.activeWorld) {
      this.sceneManager.scene.remove(this.activeWorld.root);
      this.activeWorld.dispose();
      this.activeWorld = null;
    }
    this.sceneManager.dispose();
  }
}
