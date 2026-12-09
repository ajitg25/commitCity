import * as THREE from "three";
import { SPONSOR } from "@/constants/sponsor";
import { createHelicopterModel, HELICOPTER_ROTORS } from "@/game/assets/helicopterModels";
import { ResourceManager } from "@/game/core/ResourceManager";
import { SeededRandom } from "@/game/core/SeededRandom";
import { getTowerSummitPosition } from "@/game/rendering/CrownMarker";
import type { CityWorldData } from "@/types/game";

const SCALE = 1.9;
/** Cruise speed in world units per second. */
const SPEED = 11;
const WAYPOINTS = 12;
/** Cruise at the height of the tower ranked this high on the leaderboard; taller ones are flown around. */
const CRUISE_LEADERBOARD_RANK = 6;
/** Skids hang ~1.4 (model units) below the body, so keep the body this far above a summit. */
const CLEARANCE = 1.4 * SCALE + 1.5;
/** Towers within this horizontal distance (body plus trailing banner) force a climb. */
const AVOID_RADIUS = 13 * SCALE;
/** Max climb/descent: world units of height per unit travelled. */
const CLIMB_SLOPE = 0.45;
const PROFILE_SAMPLES = 720;
const BANNER_WIDTH = 9;
const BANNER_HEIGHT = 1.9;
const BANNER_SEGMENTS = 28;
/** Local x of the banner's leading edge (rope end) behind the helicopter. */
const BANNER_START_X = -8.5;
const BANNER_CENTER_Y = -0.45;
const TAIL_HOOK = new THREE.Vector3(-4.5, 0.5, 0);

interface WavyBanner {
  mesh: THREE.Mesh;
  baseX: Float32Array;
  baseY: Float32Array;
  side: 1 | -1;
}

/**
 * A helicopter that cruises over the whole city on a smooth closed route,
 * towing a waving sponsor banner. Flies above the tallest tower so it never clips.
 */
export class SponsorHelicopter {
  readonly group = new THREE.Group();
  private readonly model = new THREE.Group();
  private readonly mainRotor = new THREE.Group();
  private readonly tailRotor = new THREE.Group();
  private readonly bannerRig = new THREE.Group();
  private readonly banners: WavyBanner[] = [];
  private readonly strobes: THREE.Mesh[] = [];
  private hitArea: THREE.Mesh | null = null;
  private curve: THREE.CatmullRomCurve3 | null = null;
  private altitudeProfile = new Float32Array(0);
  private curveLength = 1;
  private lastHeading: number | null = null;
  private roll = 0;
  private readonly tangent = new THREE.Vector3();
  private readonly point = new THREE.Vector3();

  constructor(worldData: CityWorldData, resources: ResourceManager) {
    this.group.name = "SponsorHelicopter";
    this.model.scale.setScalar(SCALE);
    this.model.rotation.order = "YZX";
    this.group.add(this.model);
    this.buildRoute(worldData);
    this.buildModel(resources);
    this.update(0, 0);
  }

  private buildRoute(worldData: CityWorldData): void {
    let extent = 0;
    const summits = worldData.towers.map((tower) => {
      extent = Math.max(extent, Math.hypot(tower.worldX, tower.worldZ));
      return getTowerSummitPosition(tower).y + (tower.isTopTen ? 4.5 : 0);
    });
    extent = Math.max(extent, worldData.worldSize * 0.3, 60);
    const byRank = worldData.towers
      .map((tower, i) => ({ rank: tower.cityRank, summit: summits[i] }))
      .sort((a, b) => a.rank - b.rank);
    const cruiseTower =
      byRank.find((t) => t.rank === CRUISE_LEADERBOARD_RANK) ??
      byRank[Math.min(CRUISE_LEADERBOARD_RANK, byRank.length) - 1];
    const cruiseLevel = cruiseTower?.summit ?? 20;
    const baseAltitude = cruiseLevel + CLEARANCE;

    const rng = new SeededRandom(`sponsor-helicopter:${worldData.config.id}`);
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < WAYPOINTS; i += 1) {
      const angle = ((i + rng.range(-0.25, 0.25)) / WAYPOINTS) * Math.PI * 2;
      // Alternate wide and tight radii so the route sweeps outskirts and downtown
      const radius = extent * (i % 2 === 0 ? rng.range(0.5, 0.8) : rng.range(0.1, 0.45));
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    let curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
    curve.arcLengthDivisions = 600;

    // Steer the route sideways around towers that rise above cruise height
    const obstacles = worldData.towers.filter((_, i) => summits[i] + CLEARANCE > baseAltitude);
    if (obstacles.length > 0) {
      const margin = AVOID_RADIUS * 1.08;
      const path = curve.getSpacedPoints(96).slice(0, 96);
      const pushOut = () => {
        for (const pt of path) {
          for (const tower of obstacles) {
            const dx = pt.x - tower.worldX;
            const dz = pt.z - tower.worldZ;
            const dist = Math.hypot(dx, dz);
            if (dist < margin) {
              const nx = dist > 1e-3 ? dx / dist : 1;
              const nz = dist > 1e-3 ? dz / dist : 0;
              pt.x = tower.worldX + nx * margin;
              pt.z = tower.worldZ + nz * margin;
            }
          }
        }
      };
      for (let iter = 0; iter < 8; iter += 1) {
        pushOut();
        const prevPts = path.map((pt) => pt.clone());
        path.forEach((pt, i) => {
          const a = prevPts[(i + path.length - 1) % path.length];
          const b = prevPts[(i + 1) % path.length];
          pt.x = pt.x * 0.5 + (a.x + b.x) * 0.25;
          pt.z = pt.z * 0.5 + (a.z + b.z) * 0.25;
        });
      }
      pushOut();
      curve = new THREE.CatmullRomCurve3(path, true, "centripetal");
      curve.arcLengthDivisions = 600;
    }
    this.curve = curve;
    this.curveLength = Math.max(curve.getLength(), 1);

    // Altitude along the route: cruise level, climbing over any taller tower near the path
    const profile = new Float32Array(PROFILE_SAMPLES);
    const p = new THREE.Vector3();
    for (let i = 0; i < PROFILE_SAMPLES; i += 1) {
      curve.getPointAt(i / PROFILE_SAMPLES, p);
      let y = baseAltitude;
      worldData.towers.forEach((tower, index) => {
        if (Math.hypot(tower.worldX - p.x, tower.worldZ - p.z) <= AVOID_RADIUS) {
          y = Math.max(y, summits[index] + CLEARANCE);
        }
      });
      profile[i] = y;
    }
    // Spread peaks outward so climbs and descents are gradual (two passes cover the wrap-around)
    const step = this.curveLength / PROFILE_SAMPLES;
    const maxDelta = CLIMB_SLOPE * step;
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < PROFILE_SAMPLES * 2; i += 1) {
        const k = i % PROFILE_SAMPLES;
        const prev = (k + PROFILE_SAMPLES - 1) % PROFILE_SAMPLES;
        profile[k] = Math.max(profile[k], profile[prev] - maxDelta);
      }
      for (let i = PROFILE_SAMPLES * 2; i > 0; i -= 1) {
        const k = i % PROFILE_SAMPLES;
        const next = (k + 1) % PROFILE_SAMPLES;
        profile[k] = Math.max(profile[k], profile[next] - maxDelta);
      }
    }
    this.altitudeProfile = profile;
  }

  private buildModel(resources: ResourceManager): void {
    const parts = createHelicopterModel();
    // Blender model faces +Z; this entity flies along +X
    const shape = new THREE.Group();
    shape.rotation.y = Math.PI / 2;
    this.model.add(shape);

    const paint = (opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      resources.trackMaterial(
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, ...opts })
      );
    const body = paint();
    const glass = resources.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: "#7dd3fc",
        emissive: new THREE.Color("#0ea5e9"),
        emissiveIntensity: 0.4,
        metalness: 0.9,
        roughness: 0.08,
        transparent: true,
        opacity: 0.55,
      })
    );
    const mesh = (name: keyof typeof parts, material: THREE.Material, parent: THREE.Object3D = shape) => {
      const m = new THREE.Mesh(resources.trackGeometry(parts[name]), material);
      parent.add(m);
      return m;
    };
    mesh("fuselage", body);
    mesh("glass", glass);
    mesh("details", body);
    mesh("hard", paint({ roughness: 0.55 }));

    this.mainRotor.position.set(...HELICOPTER_ROTORS.main);
    mesh("mainRotor", paint({ roughness: 0.6 }), this.mainRotor);
    shape.add(this.mainRotor);
    this.tailRotor.position.set(...HELICOPTER_ROTORS.tail);
    mesh("tailRotor", paint({ roughness: 0.6 }), this.tailRotor);
    shape.add(this.tailRotor);

    // Faint disc sells the motion blur of a spinning rotor
    const disc = new THREE.Mesh(
      resources.trackGeometry(new THREE.CircleGeometry(3.15, 48)),
      resources.trackMaterial(
        new THREE.MeshBasicMaterial({
          color: "#bae6fd",
          transparent: true,
          opacity: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    disc.position.set(...HELICOPTER_ROTORS.main);
    disc.position.y += 0.02;
    disc.rotation.x = -Math.PI / 2;
    shape.add(disc);

    // Invisible click target covering the aircraft and its banner, forgiving for a fingertip
    this.hitArea = new THREE.Mesh(
      resources.trackGeometry(new THREE.BoxGeometry(18, 5, 4)),
      resources.trackMaterial(new THREE.MeshBasicMaterial())
    );
    this.hitArea.position.set(-5, -0.4, 0);
    this.hitArea.visible = false;
    this.model.add(this.hitArea);

    // Navigation lights: red port, green starboard, white strobe on the fin, amber belly beacon
    const lamp = (color: string, pos: [number, number, number], radius = 0.08) => {
      const m = new THREE.Mesh(
        resources.trackGeometry(new THREE.SphereGeometry(radius, 8, 8)),
        resources.trackMaterial(new THREE.MeshBasicMaterial({ color, toneMapped: false }))
      );
      m.position.set(...pos);
      this.model.add(m);
      return m;
    };
    lamp("#f87171", [0.35, 0.12, -0.96]);
    lamp("#4ade80", [0.35, 0.12, 0.96]);
    this.strobes.push(lamp("#ffffff", [-4.55, 1.45, 0], 0.1), lamp("#fbbf24", [0.4, -0.72, 0], 0.11));

    this.buildBanner(resources);
  }

  private buildBanner(resources: ResourceManager): void {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round(1024 * (BANNER_HEIGHT / BANNER_WIDTH));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, "#0b1530");
    grad.addColorStop(1, "#13224a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = "600 34px system-ui, sans-serif";
    const labelWidth = ctx.measureText(SPONSOR.label).width;
    ctx.font = "800 98px system-ui, sans-serif";
    const nameWidth = ctx.measureText(SPONSOR.name).width;
    const gap = 36;
    const startX = (canvas.width - (labelWidth + gap + nameWidth)) / 2;
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 34px system-ui, sans-serif";
    ctx.fillText(SPONSOR.label, startX, canvas.height / 2 + 2);
    ctx.fillStyle = "#fde68a";
    ctx.font = "800 98px system-ui, sans-serif";
    ctx.fillText(SPONSOR.name, startX + labelWidth + gap, canvas.height / 2 + 4);

    const texture = resources.trackTexture(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = resources.trackMaterial(
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
    );

    const centerX = BANNER_START_X - BANNER_WIDTH / 2;
    this.bannerRig.position.copy(TAIL_HOOK);
    this.model.add(this.bannerRig);

    // Two single-sided planes so the text reads correctly from either side of the aircraft
    for (const side of [1, -1] as const) {
      const geometry = resources.trackGeometry(
        new THREE.PlaneGeometry(BANNER_WIDTH, BANNER_HEIGHT, BANNER_SEGMENTS, 1)
      );
      if (side === -1) geometry.rotateY(Math.PI);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.position.set(centerX - TAIL_HOOK.x, BANNER_CENTER_Y - TAIL_HOOK.y, 0);
      this.bannerRig.add(mesh);
      const pos = geometry.getAttribute("position");
      const baseX = new Float32Array(pos.count);
      const baseY = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i += 1) {
        baseX[i] = pos.getX(i);
        baseY[i] = pos.getY(i);
      }
      this.banners.push({ mesh, baseX, baseY, side });
    }

    // Tow rope: hook to the top and bottom of the banner's leading edge
    const leadX = BANNER_START_X - TAIL_HOOK.x;
    const top = BANNER_CENTER_Y - TAIL_HOOK.y + BANNER_HEIGHT / 2;
    const bottom = BANNER_CENTER_Y - TAIL_HOOK.y - BANNER_HEIGHT / 2;
    const ropeGeo = resources.trackGeometry(new THREE.BufferGeometry());
    ropeGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 0, leadX, top, 0, 0, 0, 0, leadX, bottom, 0], 3)
    );
    const rope = new THREE.LineSegments(
      ropeGeo,
      resources.trackMaterial(new THREE.LineBasicMaterial({ color: "#cbd5e1" }))
    );
    rope.frustumCulled = false;
    this.bannerRig.add(rope);
  }

  getPickableMeshes(): THREE.Object3D[] {
    return this.hitArea ? [this.hitArea] : [];
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    if (!this.curve) return;

    const t = ((elapsedSeconds * SPEED) / this.curveLength) % 1;
    this.curve.getPointAt(t, this.point);
    this.curve.getTangentAt(t, this.tangent);
    const f = t * PROFILE_SAMPLES;
    const i0 = Math.floor(f) % PROFILE_SAMPLES;
    const i1 = (i0 + 1) % PROFILE_SAMPLES;
    const altitude = THREE.MathUtils.lerp(this.altitudeProfile[i0], this.altitudeProfile[i1], f - Math.floor(f));
    this.group.position.set(this.point.x, altitude + Math.sin(elapsedSeconds * 1.3) * 0.22, this.point.z);

    const heading = Math.atan2(-this.tangent.z, this.tangent.x);
    let targetRoll = 0;
    if (this.lastHeading !== null && deltaSeconds > 0) {
      let diff = heading - this.lastHeading;
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      // Lean into the turn
      targetRoll = THREE.MathUtils.clamp((-diff / deltaSeconds) * 1.1, -0.5, 0.5);
    }
    this.lastHeading = heading;
    this.roll += (targetRoll - this.roll) * Math.min(1, deltaSeconds * 3);

    this.model.rotation.set(this.roll, heading, -0.1 + Math.sin(elapsedSeconds * 0.8) * 0.015);

    this.mainRotor.rotation.y += deltaSeconds * 26;
    this.tailRotor.rotation.x += deltaSeconds * 34;

    const blink = Math.sin(elapsedSeconds * 6) > 0.6;
    this.strobes.forEach((s, i) => {
      s.visible = i === 0 ? blink : !blink;
    });

    this.waveBanner(elapsedSeconds);
  }

  private waveBanner(time: number): void {
    // Gentle yaw sway of the whole banner plus a travelling ripple that grows toward the free end
    this.bannerRig.rotation.y = Math.sin(time * 1.1) * 0.05;
    for (const { mesh, baseX, baseY, side } of this.banners) {
      const pos = mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i += 1) {
        const x = baseX[i];
        // Distance from the leading edge (+x on the front plane, -x on the flipped back plane)
        const d = BANNER_WIDTH / 2 - side * x;
        const along = Math.max(0, Math.min(1, d / BANNER_WIDTH));
        const ripple =
          Math.sin(d * 1.1 - time * 5) * 0.26 * along +
          Math.sin(d * 0.5 - time * 2.4) * 0.12 * along;
        pos.setZ(i, ripple + side * 0.012);
        pos.setY(i, baseY[i] + Math.sin(d * 0.9 - time * 4.2) * 0.07 * along);
      }
      pos.needsUpdate = true;
    }
  }
}
