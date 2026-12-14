import * as THREE from "three";
import { FOUNDER } from "@/constants/founder";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GAME_CONFIG } from "@/config/game";
import type { TowerData } from "@/types/developer";
import type { CameraMode, CameraTelemetry } from "@/types/game";

interface CameraTransition {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  arcLift: number;
  progress: number;
  duration: number;
}

/**
 * Multi-mode camera controller supporting:
 * - Orbit: damped OrbitControls with WASD ground panning
 * - Fly: free-flight drone / FPV flight through streets and between skyscrapers
 * - Tour: smooth Catmull-Rom spline scenic flyover across districts and landmarks
 * - Curved Fly-To transitions to any developer tower or district
 */
export class CameraManager {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;

  private mode: CameraMode = "orbit";
  private transition: CameraTransition | null = null;
  private keysPressed = new Set<string>();
  private worldHalfBounds = 220;
  private domElement: HTMLElement;

  // Free-flight state
  private flyYaw = 0;
  private flyPitch = -0.18;
  private flySpeed = 52;
  private flyVelocity = new THREE.Vector3();
  private touchFlightInput = { forward: 0, right: 0, vertical: 0 };
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Scenic autopilot tour state
  private towers: TowerData[] = [];
  private tourCurve: THREE.CatmullRomCurve3 | null = null;
  private tourProgress = 0;
  private tourLookAhead = new THREE.Vector3();

  // Street-level walk state (viewer avatar roaming the city)
  private walkPos = new THREE.Vector3(18, 0, 22);
  private walkHeading = Math.PI * 0.75;
  private walkTouchInput = { forward: 0, turn: 0 };
  private walkStride = 0;

  private forwardVec = new THREE.Vector3();
  private rightVec = new THREE.Vector3();
  private moveDelta = new THREE.Vector3();
  private euler = new THREE.Euler(0, 0, 0, "YXZ");

  private onModeChange?: (mode: CameraMode) => void;

  constructor(
    domElement: HTMLElement,
    aspect: number,
    worldSize: number,
    onModeChange?: (mode: CameraMode) => void
  ) {
    this.domElement = domElement;
    this.worldHalfBounds = worldSize * 0.72;
    this.onModeChange = onModeChange;

    this.camera = new THREE.PerspectiveCamera(
      GAME_CONFIG.camera.fov,
      aspect,
      GAME_CONFIG.camera.near,
      GAME_CONFIG.camera.far
    );

    const { x, y, z } = GAME_CONFIG.camera.defaultOffset;
    this.camera.position.set(x, y, z);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = GAME_CONFIG.camera.dampingFactor;
    this.controls.minDistance = GAME_CONFIG.camera.minDistance;
    this.controls.maxDistance = GAME_CONFIG.camera.maxDistance;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minPolarAngle = 0.12;
    this.controls.panSpeed = GAME_CONFIG.camera.panSpeed;
    this.controls.zoomSpeed = GAME_CONFIG.camera.zoomSpeed;
    this.controls.screenSpacePanning = false;
    this.controls.target.set(0, 8, 0);
    this.controls.update();

    this.controls.addEventListener("start", this.handleUserOrbitStart);
    this.domElement.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
    this.domElement.addEventListener("wheel", this.handleWheel, { passive: true });
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clearHeldKeys);
    document.addEventListener("visibilitychange", this.clearHeldKeys);
  }

  private handleUserOrbitStart = (): void => {
    this.transition = null;
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (this.mode !== "fly") return;
    this.transition = null;
    this.isDraggingLook = true;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (this.mode !== "fly" || !this.isDraggingLook) return;
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;

    const sensitivity = 0.0042;
    this.flyYaw -= dx * sensitivity;
    this.flyPitch = THREE.MathUtils.clamp(
      this.flyPitch - dy * sensitivity,
      -Math.PI / 2 + 0.08,
      Math.PI / 2 - 0.08
    );
  };

  private handlePointerUp = (): void => {
    this.isDraggingLook = false;
  };

  private handleWheel = (event: WheelEvent): void => {
    if (this.mode !== "fly") return;
    const factor = event.deltaY < 0 ? 1.12 : 0.89;
    this.flySpeed = THREE.MathUtils.clamp(this.flySpeed * factor, 16, 160);
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (typeof event.key !== "string") return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }
    // Browser shortcuts (Cmd/Ctrl/Alt + key, e.g. Cmd + "-" to zoom the page) never
    // deliver a matching keyup on macOS, which would leave the key "stuck" down and
    // keep the camera drifting. Ignore them and drop anything already held.
    if (event.metaKey || event.ctrlKey || event.altKey) {
      this.keysPressed.clear();
      return;
    }
    this.keysPressed.add(event.key.toLowerCase());
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    // Browser autofill / password managers dispatch key events with no `key`.
    if (typeof event.key !== "string") return;
    if (event.key === "Meta" || event.key === "Control" || event.key === "Alt") {
      this.keysPressed.clear();
      return;
    }
    this.keysPressed.delete(event.key.toLowerCase());
  };

  /** Lose focus (tab switch, devtools, alt-tab) and keyup events never arrive. */
  private clearHeldKeys = (): void => {
    this.keysPressed.clear();
  };

  setTouchFlightInput(input: {
    forward?: number;
    right?: number;
    vertical?: number;
  }): void {
    if (input.forward !== undefined) this.touchFlightInput.forward = input.forward;
    if (input.right !== undefined) this.touchFlightInput.right = input.right;
    if (input.vertical !== undefined) this.touchFlightInput.vertical = input.vertical;
  }

  /** Street-walk thrusters for touch devices (forward 1/-1, turn 1/-1). */
  setTouchWalkInput(input: { forward?: number; turn?: number }): void {
    if (input.forward !== undefined) this.touchWalk(input.forward);
    if (input.turn !== undefined) this.touchTurn(input.turn);
  }

  private touchWalk(forward: number): void {
    this.walkTouchInput.forward = THREE.MathUtils.clamp(forward, -1, 1);
  }

  private touchTurn(turn: number): void {
    this.walkTouchInput.turn = THREE.MathUtils.clamp(turn, -1, 1);
  }

  /** Drops the roaming avatar at a street position (plaza by default). */
  setWalkSpawn(x: number, z: number, heading = this.walkHeading): void {
    this.walkPos.set(x, 0, z);
    this.walkHeading = heading;
  }

  /** Live avatar state consumed by the resident renderer each frame. */
  getWalkState(): { x: number; z: number; heading: number; stride: number } {
    return {
      x: this.walkPos.x,
      z: this.walkPos.z,
      heading: this.walkHeading,
      stride: this.walkStride,
    };
  }

  getMode(): CameraMode {
    return this.mode;
  }

  setMode(nextMode: CameraMode): void {
    if (this.mode === nextMode) return;
    this.transition = null;
    this.isDraggingLook = false;

    if (nextMode === "fly") {
      this.controls.enabled = false;
      this.touchFlightInput = { forward: 0, right: 0, vertical: 0 };
      // Extract current camera orientation cleanly so entering Fly Mode never jumps
      this.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
      this.flyYaw = this.euler.y;
      this.flyPitch = THREE.MathUtils.clamp(this.euler.x, -1.2, 0.8);
      this.flyVelocity.set(0, 0, 0);

      // If user was high up in orbit overview, glide down smoothly to skyline cruising height
      if (this.camera.position.y > 75) {
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(this.euler);
        const startPos = this.camera.position.clone();
        const endPos = new THREE.Vector3(
          startPos.x * 0.65,
          32,
          startPos.z * 0.65
        );
        const endTarget = endPos.clone().addScaledVector(forward, 40);
        endTarget.y = 24;
        this.startTransition(endPos, endTarget, 0.85, 4);
      }
    } else if (nextMode === "orbit") {
      this.controls.enabled = true;
      // Place orbit target ahead of current camera view
      this.camera.getWorldDirection(this.forwardVec);
      const dist = Math.min(90, Math.max(28, this.camera.position.y * 1.4));
      this.controls.target
        .copy(this.camera.position)
        .addScaledVector(this.forwardVec, dist);
      this.controls.target.y = Math.max(4, Math.min(28, this.controls.target.y));
      this.controls.update();
    } else if (nextMode === "tour") {
      this.controls.enabled = false;
      this.tourProgress = 0;
    } else if (nextMode === "walk") {
      this.controls.enabled = false;
      this.walkTouchInput = { forward: 0, turn: 0 };
    }

    this.mode = nextMode;
    this.onModeChange?.(nextMode);
  }

  configureTourFromWorld(worldSize: number, towers: TowerData[]): void {
    this.towers = towers;
    const r = worldSize * 0.36;
    const topTowers = [...towers]
      .sort((a, b) => b.virtualHeight - a.virtualHeight)
      .slice(0, 3);

    const points: THREE.Vector3[] = [
      new THREE.Vector3(-r, 28, r),
      new THREE.Vector3(0, 15, r * 0.42),
      new THREE.Vector3(r * 0.55, 22, 0),
    ];

    if (topTowers[0]) {
      points.push(
        new THREE.Vector3(
          topTowers[0].worldX + 22,
          Math.max(18, topTowers[0].sceneHeight * 0.65),
          topTowers[0].worldZ + 22
        )
      );
    }

    points.push(
      new THREE.Vector3(r * 0.3, 36, -r * 0.68),
      new THREE.Vector3(-r * 0.62, 16, -r * 0.42),
      new THREE.Vector3(-r * 0.85, 19, 0)
    );

    this.tourCurve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.5);
  }

  setWorldSize(worldSize: number): void {
    this.worldHalfBounds = worldSize * 0.72;
  }

  resize(width: number, height: number): void {
    if (height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Cinematic curved fly-to transition toward a specific tower.
   */
  focusOnTower(tower: TowerData): void {
    if (this.mode === "tour") {
      this.setMode("orbit");
    }

    // Pull back and look higher on the founder's tower so the circling blimp is in frame
    const isFounder = tower.developer.username.toLowerCase() === FOUNDER.username;
    const focusY = Math.min(tower.sceneHeight * 0.62, 26) + (isFounder ? 8 : 0);
    const endTarget = new THREE.Vector3(tower.worldX, focusY, tower.worldZ);
    const offset = GAME_CONFIG.camera.focusOffset;
    const distanceScale = (1 + tower.sceneHeight * 0.016) * (isFounder ? 1.35 : 1);
    // Approach from the side of the tower nearest the current camera, so the view is never
    // from the far side. Falls back to the default direction when the camera is almost
    // directly above the tower.
    const horizontalDistance = Math.hypot(offset.x, offset.z) * distanceScale;
    const cameraY = focusY + offset.y * 0.78 * distanceScale;
    const towardCamera = new THREE.Vector2(
      this.camera.position.x - tower.worldX,
      this.camera.position.z - tower.worldZ
    );
    if (towardCamera.lengthSq() < 4) {
      towardCamera.set(offset.x, offset.z);
    }
    towardCamera.normalize();
    const approach = this.pickClearApproach(
      tower,
      towardCamera,
      horizontalDistance,
      cameraY,
      focusY
    );
    const endPos = new THREE.Vector3(
      tower.worldX + approach.x * horizontalDistance,
      cameraY,
      tower.worldZ + approach.y * horizontalDistance
    );

    const travelDist = this.camera.position.distanceTo(endPos);
    const arcLift = THREE.MathUtils.clamp(travelDist * 0.18, 6, 30);
    const duration = THREE.MathUtils.clamp(0.65 + travelDist * 0.003, 0.75, 1.25);

    this.startTransition(endPos, endTarget, duration, arcLift);
  }

  /**
   * Starts from the side nearest the camera and swings up to ~90 degrees either way to the
   * first angle whose line of sight to the tower is not blocked by a taller neighbour.
   */
  private pickClearApproach(
    tower: TowerData,
    nearest: THREE.Vector2,
    distance: number,
    cameraY: number,
    targetY: number
  ): THREE.Vector2 {
    const blockers = this.towers.filter(
      (other) =>
        other.id !== tower.id &&
        Math.hypot(other.worldX - tower.worldX, other.worldZ - tower.worldZ) < distance + 12
    );
    const blockedCount = (dir: THREE.Vector2): number => {
      const px = tower.worldX + dir.x * distance;
      const pz = tower.worldZ + dir.y * distance;
      const dx = tower.worldX - px;
      const dz = tower.worldZ - pz;
      const lenSq = dx * dx + dz * dz;
      let count = 0;
      for (const other of blockers) {
        const t = THREE.MathUtils.clamp(
          ((other.worldX - px) * dx + (other.worldZ - pz) * dz) / lenSq,
          0,
          1
        );
        if (t > 0.96) continue;
        const cx = px + dx * t;
        const cz = pz + dz * t;
        // A neighbour beside the centre line still hides part of a wide target
        const reach =
          Math.max(other.width, other.depth) * 0.5 +
          Math.max(tower.width, tower.depth) * 0.4 +
          0.8;
        if (Math.hypot(other.worldX - cx, other.worldZ - cz) > reach) continue;
        const rayY = cameraY + (targetY - cameraY) * t;
        if (other.sceneHeight + 0.34 > rayY) count += 1;
      }
      return count;
    };

    let best = nearest;
    let bestBlocked = blockedCount(nearest);
    if (bestBlocked === 0) return nearest;
    for (const delta of [0.5, 1.0, 1.55]) {
      for (const sign of [1, -1]) {
        const dir = nearest.clone().rotateAround(new THREE.Vector2(0, 0), sign * delta);
        const blocked = blockedCount(dir);
        if (blocked < bestBlocked) {
          best = dir;
          bestBlocked = blocked;
          if (blocked === 0) return dir;
        }
      }
    }
    return best;
  }

  focusOnDistrict(centerX: number, centerZ: number): void {
    if (this.mode === "tour") {
      this.setMode("orbit");
    }
    const endTarget = new THREE.Vector3(centerX, 8, centerZ);
    const endPos = new THREE.Vector3(centerX + 58, 52, centerZ + 62);
    const travelDist = this.camera.position.distanceTo(endPos);
    this.startTransition(endPos, endTarget, 1.1, Math.min(26, travelDist * 0.16));
  }

  resetOverview(): void {
    if (this.mode !== "orbit") {
      this.setMode("orbit");
    }
    const { x, y, z } = GAME_CONFIG.camera.defaultOffset;
    this.startTransition(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(0, 8, 0),
      1.05,
      14
    );
  }

  zoomStep(factor: number): void {
    if (this.mode === "fly") {
      this.flySpeed = THREE.MathUtils.clamp(
        this.flySpeed * (factor < 1 ? 1.2 : 0.82),
        16,
        160
      );
      return;
    }
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextLength = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    offset.setLength(nextLength);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  private startTransition(
    endPos: THREE.Vector3,
    endTarget: THREE.Vector3,
    duration: number,
    arcLift = 0
  ): void {
    this.transition = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      arcLift,
      progress: 0,
      duration,
    };
  }

  getTelemetry(): CameraTelemetry {
    this.camera.getWorldDirection(this.forwardVec);
    const yaw = Math.atan2(this.forwardVec.x, -this.forwardVec.z);
    return {
      mode: this.mode,
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      yaw,
      flySpeed: Math.round(this.flySpeed),
      altitude: Math.round(this.camera.position.y),
    };
  }

  update(deltaSeconds: number): void {
    if (this.transition) {
      this.transition.progress = Math.min(
        1,
        this.transition.progress + deltaSeconds / this.transition.duration
      );
      const t = this.transition.progress;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      this.camera.position.lerpVectors(
        this.transition.startPos,
        this.transition.endPos,
        ease
      );
      // Add smooth parabolic altitude arc during long flights across the city
      this.camera.position.y += Math.sin(t * Math.PI) * this.transition.arcLift;

      this.controls.target.lerpVectors(
        this.transition.startTarget,
        this.transition.endTarget,
        ease
      );

      if (this.mode === "fly") {
        this.camera.lookAt(this.controls.target);
        this.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
        this.flyYaw = this.euler.y;
        this.flyPitch = this.euler.x;
      } else {
        this.controls.update();
      }

      if (t >= 1) {
        this.transition = null;
      }
      return;
    }

    if (this.mode === "tour" && this.tourCurve) {
      this.tourProgress = (this.tourProgress + deltaSeconds * 0.022) % 1;
      const pos = this.tourCurve.getPointAt(this.tourProgress);
      const lookPos = this.tourCurve.getPointAt((this.tourProgress + 0.035) % 1);
      // Look slightly inward toward city skyline while gliding forward
      this.tourLookAhead
        .copy(lookPos)
        .lerp(new THREE.Vector3(0, 14, 0), 0.35);

      this.camera.position.lerp(pos, 1 - Math.exp(-deltaSeconds * 4));
      this.camera.lookAt(this.tourLookAhead);
      return;
    }

    if (this.mode === "fly") {
      this.updateFreeFlight(deltaSeconds);
      return;
    }

    if (this.mode === "walk") {
      this.updateStreetWalk(deltaSeconds);
      return;
    }

    this.applyOrbitKeyboardNavigation(deltaSeconds);

    this.controls.target.x = THREE.MathUtils.clamp(
      this.controls.target.x,
      -this.worldHalfBounds,
      this.worldHalfBounds
    );
    this.controls.target.z = THREE.MathUtils.clamp(
      this.controls.target.z,
      -this.worldHalfBounds,
      this.worldHalfBounds
    );

    this.controls.update();
  }

  private updateFreeFlight(deltaSeconds: number): void {
    // Allow keyboard yaw/pitch steering with Q/E or Arrow keys in addition to mouse drag
    const turnRate = 1.65 * deltaSeconds;
    if (this.keysPressed.has("q")) this.flyYaw += turnRate;
    if (this.keysPressed.has("e")) this.flyYaw -= turnRate;

    this.euler.set(this.flyPitch, this.flyYaw, 0, "YXZ");
    this.camera.quaternion.setFromEuler(this.euler);

    this.camera.getWorldDirection(this.forwardVec);
    this.rightVec.crossVectors(this.forwardVec, THREE.Object3D.DEFAULT_UP).normalize();

    let forwardInput = this.touchFlightInput.forward;
    let rightInput = this.touchFlightInput.right;
    let verticalInput = this.touchFlightInput.vertical;

    if (this.keysPressed.has("w") || this.keysPressed.has("arrowup")) forwardInput += 1;
    if (this.keysPressed.has("s") || this.keysPressed.has("arrowdown")) forwardInput -= 1;
    if (this.keysPressed.has("d") || this.keysPressed.has("arrowright")) rightInput += 1;
    if (this.keysPressed.has("a") || this.keysPressed.has("arrowleft")) rightInput -= 1;
    if (this.keysPressed.has(" ")) verticalInput += 1;
    if (this.keysPressed.has("shift") || this.keysPressed.has("c")) verticalInput -= 1;

    forwardInput = THREE.MathUtils.clamp(forwardInput, -1, 1);
    rightInput = THREE.MathUtils.clamp(rightInput, -1, 1);
    verticalInput = THREE.MathUtils.clamp(verticalInput, -1, 1);

    const desiredVel = this.moveDelta.set(0, 0, 0);
    desiredVel.addScaledVector(this.forwardVec, forwardInput * this.flySpeed);
    desiredVel.addScaledVector(this.rightVec, rightInput * this.flySpeed * 0.85);
    desiredVel.y += verticalInput * this.flySpeed * 0.72;

    // Smooth inertia so flight feels airy and responsive
    const damping = 1 - Math.exp(-deltaSeconds * 7.5);
    this.flyVelocity.lerp(desiredVel, damping);

    this.camera.position.addScaledVector(this.flyVelocity, deltaSeconds);

    // Clamp altitude and outer world boundary
    this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, 2.4, 210);
    this.camera.position.x = THREE.MathUtils.clamp(
      this.camera.position.x,
      -this.worldHalfBounds * 1.25,
      this.worldHalfBounds * 1.25
    );
    this.camera.position.z = THREE.MathUtils.clamp(
      this.camera.position.z,
      -this.worldHalfBounds * 1.25,
      this.worldHalfBounds * 1.25
    );
  }

  /**
   * Third-person street walk: A/D or Left/Right turn, W/S or Up/Down walk, and
   * the camera trails a few metres behind the avatar at pavement height.
   */
  private updateStreetWalk(deltaSeconds: number): void {
    const turnRate = 2.1 * deltaSeconds;
    let turn = this.walkTouchInput.turn;
    if (this.keysPressed.has("a") || this.keysPressed.has("arrowleft")) turn -= 1;
    if (this.keysPressed.has("d") || this.keysPressed.has("arrowright")) turn += 1;
    this.walkHeading += THREE.MathUtils.clamp(turn, -1, 1) * turnRate;

    let forward = this.walkTouchInput.forward;
    if (this.keysPressed.has("w") || this.keysPressed.has("arrowup")) forward += 1;
    if (this.keysPressed.has("s") || this.keysPressed.has("arrowdown")) forward -= 1;
    const speed = this.keysPressed.has("shift") ? 13 : 7.5;
    forward = THREE.MathUtils.clamp(forward, -1, 1);
    this.walkStride = Math.abs(forward);

    const dirX = Math.sin(this.walkHeading);
    const dirZ = Math.cos(this.walkHeading);
    this.walkPos.x += dirX * forward * speed * deltaSeconds;
    this.walkPos.z += dirZ * forward * speed * deltaSeconds;
    const bound = this.worldHalfBounds * 0.95;
    this.walkPos.x = THREE.MathUtils.clamp(this.walkPos.x, -bound, bound);
    this.walkPos.z = THREE.MathUtils.clamp(this.walkPos.z, -bound, bound);

    const desiredCamX = this.walkPos.x - dirX * 13;
    const desiredCamZ = this.walkPos.z - dirZ * 13;
    const damping = 1 - Math.exp(-deltaSeconds * 5.5);
    this.camera.position.x += (desiredCamX - this.camera.position.x) * damping;
    this.camera.position.z += (desiredCamZ - this.camera.position.z) * damping;
    this.camera.position.y +=
      (8.2 - this.camera.position.y) * (1 - Math.exp(-deltaSeconds * 3.5));
    this.camera.lookAt(this.walkPos.x, 2.2, this.walkPos.z);
  }

  private applyOrbitKeyboardNavigation(deltaSeconds: number): void {
    if (this.keysPressed.size === 0) return;

    let forwardInput = 0;
    let rightInput = 0;
    if (this.keysPressed.has("w") || this.keysPressed.has("arrowup")) forwardInput += 1;
    if (this.keysPressed.has("s") || this.keysPressed.has("arrowdown")) forwardInput -= 1;
    if (this.keysPressed.has("d") || this.keysPressed.has("arrowright")) rightInput += 1;
    if (this.keysPressed.has("a") || this.keysPressed.has("arrowleft")) rightInput -= 1;

    if (forwardInput !== 0 || rightInput !== 0) {
      this.camera.getWorldDirection(this.forwardVec);
      this.forwardVec.y = 0;
      this.forwardVec.normalize();
      this.rightVec.crossVectors(this.forwardVec, THREE.Object3D.DEFAULT_UP).normalize();

      const speed = 82 * deltaSeconds;
      this.moveDelta
        .set(0, 0, 0)
        .addScaledVector(this.forwardVec, forwardInput * speed)
        .addScaledVector(this.rightVec, rightInput * speed);

      this.camera.position.add(this.moveDelta);
      this.controls.target.add(this.moveDelta);
    }

    if (this.keysPressed.has("=") || this.keysPressed.has("+")) {
      this.zoomStep(1 - 0.9 * deltaSeconds);
    }
    if (this.keysPressed.has("-")) {
      this.zoomStep(1 + 0.9 * deltaSeconds);
    }
  }

  dispose(): void {
    this.controls.removeEventListener("start", this.handleUserOrbitStart);
    this.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);
    this.domElement.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.clearHeldKeys);
    document.removeEventListener("visibilitychange", this.clearHeldKeys);
    this.controls.dispose();
  }
}
