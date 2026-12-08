import * as THREE from "three";
import { FOUNDER } from "@/constants/founder";
import { BLIMP_PROPELLERS, createBlimpModel } from "@/game/assets/blimpModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { getTowerSummitPosition } from "@/game/rendering/CrownMarker";
import type { CityWorldData } from "@/types/game";

const ORBIT_RADIUS = 10;
const ORBIT_SECONDS = 36;
/** Half the banner width: how far the airship reaches beyond its orbit path. */
const REACH = 6;
/** Distance from the airship's origin down to the bottom edge of the banner. */
const HANG_DEPTH = 5.5;

/** Airship that circles the founder's tower towing a name banner. */
export class FounderBlimp {
  readonly group = new THREE.Group();
  private center = { x: 0, z: 0 };
  private altitude = 0;
  private propellers: THREE.Group[] = [];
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
    const parts = createBlimpModel();
    const standard = (opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      resources.trackMaterial(
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, ...opts })
      );
    const hull = standard({ emissive: new THREE.Color("#b45309"), emissiveIntensity: 0.16 });
    const trim = standard();
    const glass = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: "#7dd3fc",
        emissive: new THREE.Color("#0ea5e9"),
        emissiveIntensity: 0.4,
        metalness: 0.9,
        roughness: 0.08,
        transparent: true,
        opacity: 0.6,
      })
    );
    const dark = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: "#1e293b",
        emissive: new THREE.Color("#0f172a"),
        emissiveIntensity: 0.2,
        roughness: 0.4,
        metalness: 0.35,
      })
    );

    const add = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      position: [number, number, number],
      parent: THREE.Object3D = this.group
    ) => {
      const mesh = new THREE.Mesh(geometry, material);
      resources.trackGeometry(geometry);
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    };

    // Invisible click target covering airship and banner, forgiving enough for a fingertip
    this.hitArea = add(
      new THREE.BoxGeometry(11.6, 8, 4.4),
      resources.trackMaterial(new THREE.MeshBasicMaterial()),
      [0, -1.9, 0]
    );
    this.hitArea.visible = false;

    // Blender model faces +Z; the airship flies along +X
    const shape = new THREE.Group();
    shape.rotation.y = Math.PI / 2;
    this.group.add(shape);
    add(parts.envelope, hull, [0, 0, 0], shape);
    add(parts.fins, trim, [0, 0, 0], shape);
    add(parts.gondola, trim, [0, 0, 0], shape);
    add(parts.glass, glass, [0, 0, 0], shape);
    add(parts.details, trim, [0, 0, 0], shape);
    resources.trackGeometry(parts.propeller);
    for (const position of BLIMP_PROPELLERS) {
      const prop = new THREE.Group();
      prop.position.set(position[0], position[1], position[2]);
      prop.add(new THREE.Mesh(parts.propeller, trim));
      shape.add(prop);
      this.propellers.push(prop);
    }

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
    add(bannerGeo, bannerMat, [0, -4.45, 0.02]);
    add(bannerGeo, bannerMat, [0, -4.45, -0.02]).rotation.y = Math.PI;
    for (const x of [-1, 1]) {
      add(new THREE.BoxGeometry(0.05, 0.75, 0.05), dark, [x * 1.1, -3.05, 0]);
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
    for (const prop of this.propellers) prop.rotation.z += deltaSeconds * 22;
  }
}
