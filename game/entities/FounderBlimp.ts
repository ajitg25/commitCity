import * as THREE from "three";
import { FOUNDER } from "@/constants/founder";
import { ResourceManager } from "@/game/core/ResourceManager";
import { getTowerSummitPosition } from "@/game/rendering/CrownMarker";
import type { CityWorldData } from "@/types/game";

const ORBIT_RADIUS = 10;
const ORBIT_SECONDS = 36;
/** Half the banner width: how far the airship reaches beyond its orbit path. */
const REACH = 6;
/** Distance from the airship's origin down to the bottom edge of the banner. */
const HANG_DEPTH = 5;

/** Airship that circles the founder's tower towing a name banner. */
export class FounderBlimp {
  readonly group = new THREE.Group();
  private center = { x: 0, z: 0 };
  private altitude = 0;
  private propeller = new THREE.Group();
  private enabled = false;
  private hitArea: THREE.Mesh | null = null;

  constructor(worldData: CityWorldData, resources: ResourceManager) {
    this.group.name = "FounderBlimp";
    const home = worldData.towers.find(
      (t) => t.developer.username.toLowerCase() === FOUNDER.username
    );
    if (!home) return;
    this.enabled = true;
    this.center = { x: home.worldX, z: home.worldZ };

    // Fly above every building the orbit passes over, so it never clips a skyscraper
    const clearRadius = Math.hypot(ORBIT_RADIUS, REACH) + 3;
    let highest = getTowerSummitPosition(home).y;
    for (const tower of worldData.towers) {
      if (Math.hypot(tower.worldX - home.worldX, tower.worldZ - home.worldZ) <= clearRadius) {
        // Top-10 towers carry a crown above their summit
        highest = Math.max(highest, getTowerSummitPosition(tower).y + (tower.isTopTen ? 4.5 : 0));
      }
    }
    this.altitude = highest + HANG_DEPTH + 2.5;

    this.build(resources);
    this.update(0, 0);
  }

  private build(resources: ResourceManager): void {
    const standard = (color: string, emissive: string, intensity: number) =>
      resources.trackMaterial(
        new THREE.MeshStandardMaterial({
          color,
          emissive: new THREE.Color(emissive),
          emissiveIntensity: intensity,
          roughness: 0.4,
          metalness: 0.35,
        })
      );
    const hull = standard("#fbbf24", "#b45309", 0.35);
    const trim = standard("#38bdf8", "#0284c7", 0.6);
    const dark = standard("#1e293b", "#0f172a", 0.2);

    const add = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      position: [number, number, number],
      parent: THREE.Object3D = this.group
    ) => {
      const mesh = new THREE.Mesh(resources.trackGeometry(geometry), material);
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    };

    // Invisible click target covering airship and banner, forgiving enough for a fingertip
    this.hitArea = add(
      new THREE.BoxGeometry(11.6, 7, 3.8),
      resources.trackMaterial(new THREE.MeshBasicMaterial()),
      [0, -1.5, 0]
    );
    this.hitArea.visible = false;

    // Envelope (nose points along +X)
    add(new THREE.SphereGeometry(1, 20, 14), hull, [0, 0, 0]).scale.set(4.6, 1.7, 1.7);
    add(new THREE.TorusGeometry(1.69, 0.12, 8, 28), trim, [0, 0, 0]).rotation.y = Math.PI / 2;

    // Tail fins
    add(new THREE.BoxGeometry(1.5, 3.9, 0.14), trim, [-3.8, 0, 0]);
    add(new THREE.BoxGeometry(1.5, 0.14, 3.9), trim, [-3.8, 0, 0]);

    // Gondola and propeller
    add(new THREE.BoxGeometry(2.2, 0.7, 0.9), dark, [0.2, -1.95, 0]);
    this.propeller.position.set(-1.1, -1.95, 0);
    add(new THREE.BoxGeometry(0.1, 1.2, 0.16), trim, [0, 0, 0], this.propeller);
    add(new THREE.BoxGeometry(0.1, 0.16, 1.2), trim, [0, 0, 0], this.propeller);
    this.group.add(this.propeller);

    // Hanging banner: two front-facing planes so the text reads correctly from both sides
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#091224";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 82px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(FOUNDER.bannerText, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 70);

    const texture = resources.trackTexture(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const bannerMat = resources.trackMaterial(
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
    );
    const bannerGeo = new THREE.PlaneGeometry(11.2, 2.1);
    add(bannerGeo, bannerMat, [0, -3.9, 0.02]);
    add(bannerGeo, bannerMat, [0, -3.9, -0.02]).rotation.y = Math.PI;
    for (const x of [-1, 1]) {
      add(new THREE.BoxGeometry(0.05, 1.7, 0.05), dark, [x, -2.3, 0]);
    }
  }

  getPickableMeshes(): THREE.Object3D[] {
    return this.hitArea ? [this.hitArea] : [];
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    if (!this.enabled) return;
    const angle = (elapsedSeconds / ORBIT_SECONDS) * Math.PI * 2;
    this.group.position.set(
      this.center.x + Math.cos(angle) * ORBIT_RADIUS,
      this.altitude + Math.sin(elapsedSeconds * 0.9) * 0.45,
      this.center.z + Math.sin(angle) * ORBIT_RADIUS
    );
    // Turn the nose along the direction of travel
    this.group.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));
    this.propeller.rotation.x += deltaSeconds * 14;
  }
}
