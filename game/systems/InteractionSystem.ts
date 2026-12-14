import * as THREE from "three";
import { FOUNDER } from "@/constants/founder";
import type { CityHelicopter } from "@/game/entities/CityHelicopter";
import type { FounderBlimp } from "@/game/entities/FounderBlimp";
import type { ResidentAvatarSystem } from "@/game/entities/Residents";
import { trackFounderProfileClick } from "@/lib/analytics/events";
import type { TowerRenderer } from "@/game/rendering/TowerRenderer";
import type { TowerData } from "@/types/developer";
import type {
  HoveredPerkInfo,
  HoveredResidentInfo,
  HoveredTowerInfo,
} from "@/types/game";
import type { ResidentAvatar } from "@/types/resident";

export interface InteractionCallbacks {
  onTowerHover: (info: HoveredTowerInfo | null) => void;
  onTowerSelect: (tower: TowerData | null) => void;
  onPerkHover?: (info: HoveredPerkInfo | null) => void;
  onHelicopterHover?: (over: boolean) => void;
  onResidentHover?: (info: HoveredResidentInfo | null) => void;
  onResidentSelect?: (resident: ResidentAvatar | null) => void;
}

/**
 * Handles pointer raycasting against instanced developer towers with
 * click-vs-drag differentiation so camera orbiting never triggers false clicks.
 */
export class InteractionSystem {
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private domElement: HTMLElement;
  private camera: THREE.Camera;
  private towerRenderer: TowerRenderer | null = null;
  private founderBlimp: FounderBlimp | null = null;
  private cityHelicopter: CityHelicopter | null = null;
  private residentSystem: ResidentAvatarSystem | null = null;
  private overHelicopter = false;
  private callbacks: InteractionCallbacks;

  private downX = 0;
  private downY = 0;
  private lastHoveredId: string | null = null;
  private lastHoverEmitX = -999;
  private lastHoverEmitY = -999;
  private lastPerk: "founder" | null = null;
  private lastPerkX = -999;
  private lastPerkY = -999;
  private lastResidentHover: string | null = null;

  constructor(
    domElement: HTMLElement,
    camera: THREE.Camera,
    callbacks: InteractionCallbacks
  ) {
    this.domElement = domElement;
    this.camera = camera;
    this.callbacks = callbacks;

    this.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.domElement.addEventListener("pointerleave", this.handlePointerLeave);
  }

  setTowerRenderer(renderer: TowerRenderer | null): void {
    this.towerRenderer = renderer;
    this.lastHoveredId = null;
  }

  setFounderBlimp(blimp: FounderBlimp | null): void {
    this.founderBlimp = blimp;
  }

  setCityHelicopter(helicopter: CityHelicopter | null): void {
    this.cityHelicopter = helicopter;
    this.setOverHelicopter(false);
  }

  setResidentSystem(system: ResidentAvatarSystem | null): void {
    this.residentSystem = system;
    this.lastResidentHover = null;
    this.callbacks.onResidentHover?.(null);
  }

  private setOverHelicopter(over: boolean): void {
    if (over === this.overHelicopter) return;
    this.overHelicopter = over;
    this.callbacks.onHelicopterHover?.(over);
  }

  private isOverBlimp(clientX: number, clientY: number): boolean {
    return this.isOverAircraft(this.founderBlimp?.getPickableMeshes(), clientX, clientY);
  }

  /** True when an aircraft is under the pointer and no tower stands in front of it. */
  private isOverAircraft(
    pickables: THREE.Object3D[] | undefined,
    clientX: number,
    clientY: number
  ): boolean {
    const rect = this.domElement.getBoundingClientRect();
    if (!pickables || rect.width === 0 || rect.height === 0) return false;

    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const [blimpHit] = this.raycaster.intersectObjects(pickables, false);
    if (!blimpHit) return false;
    const [towerHit] = this.towerRenderer
      ? this.raycaster.intersectObjects(this.towerRenderer.getPickableMeshes(), false)
      : [];
    return !towerHit || blimpHit.distance < towerHit.distance;
  }

  private pickTower(clientX: number, clientY: number): {
    tower: TowerData | null;
    distance: number;
    screenX: number;
    screenY: number;
  } {
    const rect = this.domElement.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    if (!this.towerRenderer || rect.width === 0 || rect.height === 0) {
      return { tower: null, distance: Infinity, screenX, screenY };
    }

    this.pointerNDC.x = (screenX / rect.width) * 2 - 1;
    this.pointerNDC.y = -(screenY / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.towerRenderer.getPickableMeshes(),
      false
    );

    if (hits.length === 0) {
      return { tower: null, distance: Infinity, screenX, screenY };
    }

    const tower = this.towerRenderer.resolveTowerFromHit(hits[0]);
    return { tower, distance: hits[0].distance, screenX, screenY };
  }

  private pickResident(clientX: number, clientY: number): {
    resident: ResidentAvatar | null;
    distance: number;
    screenX: number;
    screenY: number;
  } {
    const rect = this.domElement.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    if (
      !this.residentSystem ||
      rect.width === 0 ||
      rect.height === 0
    ) {
      return { resident: null, distance: Infinity, screenX, screenY };
    }

    this.pointerNDC.x = (screenX / rect.width) * 2 - 1;
    this.pointerNDC.y = -(screenY / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.residentSystem.getPickableMeshes(),
      false
    );
    if (hits.length === 0) {
      return { resident: null, distance: Infinity, screenX, screenY };
    }
    return {
      resident: this.residentSystem.resolveResidentFromMesh(hits[0].object),
      distance: hits[0].distance,
      screenX,
      screenY,
    };
  }

  private handlePointerMove = (event: PointerEvent): void => {
    const overBlimp = this.isOverBlimp(event.clientX, event.clientY);
    this.setOverHelicopter(
      this.isOverAircraft(this.cityHelicopter?.getPickableMeshes(), event.clientX, event.clientY)
    );
    const picked = this.pickTower(event.clientX, event.clientY);
    const residentPick = this.pickResident(event.clientX, event.clientY);
    const residentWins =
      residentPick.resident !== null &&
      residentPick.distance < picked.distance;
    const { screenX, screenY } = residentWins ? residentPick : picked;
    const tower = residentWins || overBlimp ? null : picked.tower;
    const resident = residentWins ? residentPick.resident : null;
    this.domElement.style.cursor =
      overBlimp || tower || resident ? "pointer" : "grab";

    this.emitPerkHover(overBlimp ? "founder" : null, event.clientX, event.clientY);

    const residentId = resident?.username.toLowerCase() ?? null;
    if (residentId !== this.lastResidentHover) {
      this.lastResidentHover = residentId;
      this.callbacks.onResidentHover?.(
        resident && residentId !== null
          ? { resident, screenX, screenY }
          : null,
      );
    }

    const nextId = tower?.id ?? null;
    const idChanged = nextId !== this.lastHoveredId;

    if (this.towerRenderer && idChanged) {
      this.towerRenderer.setHoveredTower(tower);
      this.lastHoveredId = nextId;
    }

    // Throttle React hover state updates: emit on tower change or >14px movement while hovering
    if (idChanged) {
      this.lastHoverEmitX = screenX;
      this.lastHoverEmitY = screenY;
      this.callbacks.onTowerHover(tower ? { tower, screenX, screenY } : null);
    } else if (tower && Math.hypot(screenX - this.lastHoverEmitX, screenY - this.lastHoverEmitY) > 14) {
      this.lastHoverEmitX = screenX;
      this.lastHoverEmitY = screenY;
      this.callbacks.onTowerHover({ tower, screenX, screenY });
    }
  };

  private emitPerkHover(perk: "founder" | null, clientX: number, clientY: number): void {
    if (!this.callbacks.onPerkHover) return;
    const rect = this.domElement.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    const moved = Math.hypot(screenX - this.lastPerkX, screenY - this.lastPerkY) > 4;
    if (perk === this.lastPerk && (perk === null || !moved)) return;
    this.lastPerk = perk;
    this.lastPerkX = screenX;
    this.lastPerkY = screenY;
    if (perk === "founder") {
      this.callbacks.onPerkHover({
        title: "@ajitg25",
        badge: "Builder",
        subtitle: "Founder of Gitropolis",
        hint: "Click to open on X ↗",
        screenX,
        screenY,
      });
    } else {
      this.callbacks.onPerkHover(null);
    }
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.downX = event.clientX;
    this.downY = event.clientY;
  };

  private handlePointerUp = (event: PointerEvent): void => {
    // Only treat as a click if pointer didn't drag to orbit/pan
    const dragDistance = Math.hypot(
      event.clientX - this.downX,
      event.clientY - this.downY
    );
    if (dragDistance > 6) return;

    if (this.isOverBlimp(event.clientX, event.clientY)) {
      trackFounderProfileClick();
      window.open(FOUNDER.xUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const picked = this.pickTower(event.clientX, event.clientY);
    const residentPick = this.pickResident(event.clientX, event.clientY);
    if (
      residentPick.resident &&
      residentPick.distance < picked.distance
    ) {
      // A nearer avatar wins the click: say hi instead of flying to the tower.
      this.callbacks.onResidentSelect?.(residentPick.resident);
      return;
    }

    const { tower } = picked;
    if (this.towerRenderer) {
      this.towerRenderer.setSelectedTower(tower);
    }
    this.callbacks.onTowerSelect(tower);
  };

  private handlePointerLeave = (): void => {
    this.setOverHelicopter(false);
    if (this.lastResidentHover !== null) {
      this.lastResidentHover = null;
      this.callbacks.onResidentHover?.(null);
    }
    if (this.lastPerk !== null) {
      this.lastPerk = null;
      this.callbacks.onPerkHover?.(null);
    }
    if (this.towerRenderer && this.lastHoveredId !== null) {
      this.towerRenderer.setHoveredTower(null);
      this.lastHoveredId = null;
    }
    this.callbacks.onTowerHover(null);
  };

  dispose(): void {
    this.domElement.removeEventListener("pointermove", this.handlePointerMove);
    this.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.domElement.removeEventListener("pointerleave", this.handlePointerLeave);
  }
}
