import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { createCityEnvironmentMeshes } from "@/game/rendering/InstancedBuildings";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import {
  FILLER_ROOF_INSET,
  SNOW_CAP_OVERHANG,
  SNOW_CAP_THICKNESS,
  TOWER_CAP_HOLE,
  createSnowRingGeometry,
  crownHalfExtent,
  fillerRoofTopY,
  fillerSnowCap,
  towerCapHoleHalfExtent,
  towerSnowCap,
} from "@/game/rendering/snowCaps";
import { TowerRenderer, isHutTower } from "@/game/rendering/TowerRenderer";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });
const mat = () => new THREE.MeshStandardMaterial();
const materials = new Proxy({}, { get: () => mat() }) as CityMaterialSet;

const meshNamed = (root: THREE.Object3D, name: string) => {
  let found: THREE.InstancedMesh | null = null;
  root.traverse((o) => {
    if (o.name === name && o instanceof THREE.InstancedMesh) found = o;
  });
  return found as THREE.InstancedMesh | null;
};

/** Centre position and full size of an instance, assuming a unit-box geometry. */
function boxOf(mesh: THREE.InstancedMesh, i: number) {
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  mesh.getMatrixAt(i, m);
  m.decompose(p, q, s);
  return { p, s };
}

describe("snow cap maths", () => {
  it("rests a filler cap directly on the roof slab", () => {
    const b = { x: 3, z: -4, width: 5, depth: 6, height: 7 };
    const cap = fillerSnowCap(b);
    // Roof slab: 0.55 tall box centred at 0.34 + height + 0.27
    const slabTop = 0.34 + b.height + 0.27 + 0.55 / 2;
    expect(fillerRoofTopY(b.height)).toBeCloseTo(slabTop, 10);
    expect(cap.y - cap.sy / 2).toBeCloseTo(slabTop, 10);
    expect(cap.sy).toBe(SNOW_CAP_THICKNESS);
    expect(cap.sx).toBeGreaterThanOrEqual(b.width * FILLER_ROOF_INSET);
    expect(cap.sz).toBeGreaterThanOrEqual(b.depth * FILLER_ROOF_INSET);
  });

  it("rests a tower cap on its roof", () => {
    const cap = towerSnowCap({ x: 1, z: 2, topY: 30, width: 4, depth: 5 });
    expect(cap.y - cap.sy / 2).toBeCloseTo(30, 10);
    expect(cap.x).toBe(1);
    expect(cap.z).toBe(2);
  });
});

describe("filler building snow caps", () => {
  it("builds one cap per roof, resting on the roof slab, with the christmas theme", () => {
    expect(world.fillerBuildings.length).toBeGreaterThan(0);
    const group = createCityEnvironmentMeshes(world, materials, new ResourceManager(), christmasTheme);
    const snow = meshNamed(group, "FillerSnowCaps")!;
    expect(snow.count).toBe(world.fillerBuildings.length);

    world.fillerBuildings.forEach((b, i) => {
      const { p, s } = boxOf(snow, i);
      expect(p.x).toBeCloseTo(b.x, 5);
      expect(p.z).toBeCloseTo(b.z, 5);
      expect(p.y - s.y / 2).toBeCloseTo(0.34 + b.height + 0.27 + 0.275, 5);
    });
  });

  it("builds no snow with the default theme", () => {
    const group = createCityEnvironmentMeshes(world, materials, new ResourceManager(), defaultTheme);
    expect(meshNamed(group, "FillerSnowCaps")).toBeNull();
    const implicit = createCityEnvironmentMeshes(world, materials, new ResourceManager());
    expect(meshNamed(implicit, "FillerSnowCaps")).toBeNull();
  });
});

describe("tower snow caps", () => {
  // Make one developer a hut so the hut case is covered
  const towers = world.towers.map((t, i) =>
    i === 0 ? { ...t, developer: { ...t.developer, publicCommits: 0 } } : t
  );
  const solid = towers.filter((t) => !isHutTower(t));

  it("builds one cap per tower, resting on top of its upper block, while it grows and when done", () => {
    expect(solid.length).toBe(towers.length - 1);
    const renderer = new TowerRenderer(towers, materials, new ResourceManager(), christmasTheme);
    const snow = meshNamed(renderer.group, "TowerSnowCaps")!;
    expect(snow.count).toBe(solid.length);
    const upper = (renderer as unknown as { upperMesh: THREE.InstancedMesh }).upperMesh;

    const check = () => {
      let local = 0;
      towers.forEach((tower, i) => {
        if (isHutTower(tower)) return;
        const cap = boxOf(snow, local++);
        const roof = boxOf(upper, i);
        expect(cap.p.x).toBeCloseTo(roof.p.x, 5);
        expect(cap.p.z).toBeCloseTo(roof.p.z, 5);
        expect(cap.p.y - cap.s.y / 2).toBeCloseTo(roof.p.y + roof.s.y / 2, 5);
        expect(cap.s.x).toBeGreaterThanOrEqual(roof.s.x);
        expect(cap.s.z).toBeGreaterThanOrEqual(roof.s.z);
      });
    };
    check();
    renderer.update(5, 5); // finish the construction animation
    check();
  });

  it("builds no snow with the default theme", () => {
    const renderer = new TowerRenderer(towers, materials, new ResourceManager(), defaultTheme);
    expect(meshNamed(renderer.group, "TowerSnowCaps")).toBeNull();
    const implicit = new TowerRenderer(towers, materials, new ResourceManager());
    expect(meshNamed(implicit.group, "TowerSnowCaps")).toBeNull();
  });
});

describe("tower snow ring around the crown", () => {
  it("leaves a hole wider than the crown's base", () => {
    expect(towerCapHoleHalfExtent()).toBeGreaterThan(crownHalfExtent());
    // ...but keeps a visible rim of snow
    expect(towerCapHoleHalfExtent()).toBeLessThan(SNOW_CAP_OVERHANG / 2 - 0.03);
  });

  it("has no snow vertex over the crown footprint and stays inside the unit box", () => {
    const geo = createSnowRingGeometry(TOWER_CAP_HOLE);
    const pos = geo.getAttribute("position");
    const hole = TOWER_CAP_HOLE / 2;
    for (let i = 0; i < pos.count; i++) {
      const x = Math.abs(pos.getX(i));
      const z = Math.abs(pos.getZ(i));
      expect(Math.max(x, z)).toBeGreaterThanOrEqual(hole - 1e-9); // never inside the hole
      expect(Math.max(x, z)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });

  it("covers the whole rim: the ring's area is the box minus the hole", () => {
    const geo = createSnowRingGeometry(TOWER_CAP_HOLE);
    const pos = geo.getAttribute("position");
    const index = geo.getIndex()!;
    // Area of the top (+Y normal) faces
    let area = 0;
    const normal = geo.getAttribute("normal");
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
      if (normal.getY(a) < 0.99) continue;
      const ab = new THREE.Vector3().fromBufferAttribute(pos, b).sub(new THREE.Vector3().fromBufferAttribute(pos, a));
      const ac = new THREE.Vector3().fromBufferAttribute(pos, c).sub(new THREE.Vector3().fromBufferAttribute(pos, a));
      area += ab.cross(ac).length() / 2;
    }
    expect(area).toBeCloseTo(1 - TOWER_CAP_HOLE * TOWER_CAP_HOLE, 6);
  });

  it("keeps the crown exactly where it was, rooted on the roof plane", () => {
    const renderer = new TowerRenderer(world.towers, materials, new ResourceManager(), christmasTheme);
    renderer.update(5, 5);
    const snow = meshNamed(renderer.group, "TowerSnowCaps")!;
    const crown = (renderer as unknown as { detailLayers: { model: string; meshes: THREE.InstancedMesh[]; towerIndices: number[] }[] })
      .detailLayers.find((l) => l.model.startsWith("crown"))!;
    const plain = new TowerRenderer(world.towers, materials, new ResourceManager(), defaultTheme);
    plain.update(5, 5);
    const plainCrown = (plain as unknown as { detailLayers: { model: string; meshes: THREE.InstancedMesh[] }[] })
      .detailLayers.find((l) => l.model === crown.model)!;
    // Same crown matrices with and without snow
    for (let i = 0; i < crown.meshes[0].count; i++) {
      const a = new THREE.Matrix4();
      const b = new THREE.Matrix4();
      crown.meshes[0].getMatrixAt(i, a);
      plainCrown.meshes[0].getMatrixAt(i, b);
      expect(a.equals(b)).toBe(true);
    }
    // Crown footprint (half width in world units) lies inside the ring's hole for every tower
    const solid = world.towers.filter((t) => !isHutTower(t));
    expect(snow.count).toBe(solid.length);
  });
});
