import * as THREE from "three";
import { FOUNDER } from "@/constants/founder";
import { SPONSOR } from "@/constants/sponsor";
import type { FounderBlimp } from "@/game/entities/FounderBlimp";
import type { SponsorHelicopter } from "@/game/entities/SponsorHelicopter";
import { trackFounderProfileClick, trackSponsorClick } from "@/lib/analytics/events";
import type { TowerRenderer } from "@/game/rendering/TowerRenderer";
import type { TowerData } from "@/types/developer";
import type { HoveredPerkInfo, HoveredTowerInfo } from "@/types/game";

export interface InteractionCallbacks {
  onTowerHover: (info: HoveredTowerInfo | null) => void;
  onTowerSelect: (tower: TowerData | null) => void;
  onPerkHover?: (info: HoveredPerkInfo | null) => void;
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
  private sponsorHelicopter: SponsorHelicopter | null = null;
  private callbacks: InteractionCallbacks;

  private downX = 0;
  private downY = 0;
  private lastHoveredId: string | null = null;
  private lastHoverEmitX = -999;
  private lastHoverEmitY = -999;
  private lastPerk: "founder" | "sponsor" | null = null;
  private lastPerkX = -999;
  private lastPerkY = -999;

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

  setSponsorHelicopter(helicopter: SponsorHelicopter | null): void {
    this.sponsorHelicopter = helicopter;
  }

  /** Which flying perk is under the pointer with no tower in front of it. */
  private pickPerk(clientX: number, clientY: number): "founder" | "sponsor" | null {
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const [blimpHit] = this.founderBlimp
      ? this.raycaster.intersectObjects(this.founderBlimp.getPickableMeshes(), false)
      : [];
    const [heliHit] = this.sponsorHelicopter
      ? this.raycaster.intersectObjects(this.sponsorHelicopter.getPickableMeshes(), false)
      : [];
    const perkHit =
      blimpHit && (!heliHit || blimpHit.distance <= heliHit.distance) ? blimpHit : heliHit;
    if (!perkHit) return null;
    const [towerHit] = this.towerRenderer
      ? this.raycaster.intersectObjects(this.towerRenderer.getPickableMeshes(), false)
      : [];
    if (towerHit && towerHit.distance <= perkHit.distance) return null;
    return perkHit === blimpHit ? "founder" : "sponsor";
  }

  private pickTower(clientX: number, clientY: number): {
    tower: TowerData | null;
    screenX: number;
    screenY: number;
  } {
    const rect = this.domElement.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    if (!this.towerRenderer || rect.width === 0 || rect.height === 0) {
      return { tower: null, screenX, screenY };
    }

    this.pointerNDC.x = (screenX / rect.width) * 2 - 1;
    this.pointerNDC.y = -(screenY / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.towerRenderer.getPickableMeshes(),
      false
    );

    if (hits.length === 0) {
      return { tower: null, screenX, screenY };
    }

    const tower = this.towerRenderer.resolveTowerFromHit(hits[0]);
    return { tower, screenX, screenY };
  }

  private handlePointerMove = (event: PointerEvent): void => {
    const perk = this.pickPerk(event.clientX, event.clientY);
    const overBlimp = perk !== null;
    const picked = this.pickTower(event.clientX, event.clientY);
    const { screenX, screenY } = picked;
    const tower = overBlimp ? null : picked.tower;
    this.domElement.style.cursor = overBlimp || tower ? "pointer" : "grab";
    this.emitPerkHover(perk, event.clientX, event.clientY);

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

  private emitPerkHover(perk: "founder" | "sponsor" | null, clientX: number, clientY: number): void {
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
    } else if (perk === "sponsor") {
      this.callbacks.onPerkHover({
        title: SPONSOR.name,
        badge: "Sponsor",
        subtitle: "Flying over Gitropolis",
        hint: "Click to visit ↗",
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

    const perk = this.pickPerk(event.clientX, event.clientY);
    if (perk === "founder") {
      trackFounderProfileClick();
      window.open(FOUNDER.xUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (perk === "sponsor") {
      trackSponsorClick(SPONSOR.name);
      window.open(SPONSOR.url, "_blank", "noopener,noreferrer");
      return;
    }

    const { tower } = this.pickTower(event.clientX, event.clientY);
    if (this.towerRenderer) {
      this.towerRenderer.setSelectedTower(tower);
    }
    this.callbacks.onTowerSelect(tower);
  };

  private handlePointerLeave = (): void => {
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
