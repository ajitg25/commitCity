import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { PedestrianSystem } from "@/game/entities/Pedestrian";
import { HEAD_TOP_Y, HEAD_WIDTH, createSantaHatGeometry, santaHatDims } from "@/game/entities/santaHat";
import { ResourceManager } from "@/game/core/ResourceManager";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 20) });
const materials = { pedestrianBody: new THREE.MeshStandardMaterial() } as CityMaterialSet;
const COUNT = 25;

const build = (theme: typeof defaultTheme) =>
  new PedestrianSystem(world, COUNT, materials, new ResourceManager(), theme);

describe("santa hat geometry", () => {
  it("sits on the head top, is no wider than the head and has a red cone, white brim and pompom", () => {
    const dims = santaHatDims();
    const geo = createSantaHatGeometry(dims);
    const box = geo.boundingBox!;
    expect(box.min.y).toBeGreaterThan(HEAD_TOP_Y - 0.08);
    expect(box.min.y).toBeLessThanOrEqual(HEAD_TOP_Y);
    expect(box.max.y).toBeGreaterThan(HEAD_TOP_Y + 0.3);
    expect(box.max.x - box.min.x).toBeLessThan(HEAD_WIDTH * 1.3);
    expect((box.max.x + box.min.x) / 2).toBeCloseTo(0, 5);

    const colors = geo.getAttribute("color");
    const seen = new Set<string>();
    for (let i = 0; i < colors.count; i += 1) {
      seen.add([colors.getX(i), colors.getY(i), colors.getZ(i)].map((v) => v.toFixed(2)).join(","));
    }
    expect(seen.size).toBe(2); // red and white
  });
});

describe("pedestrian hats", () => {
  it("puts exactly one hat per person on the head, with the head's transform", () => {
    const system = build(christmasTheme);
    const hats = system.hatMesh!;
    expect(hats).not.toBeNull();
    expect(hats.count).toBe(COUNT);
    expect(system.heads.count).toBe(COUNT);

    const headM = new THREE.Matrix4();
    const hatM = new THREE.Matrix4();
    const bottom = new THREE.Vector3();
    const headTop = new THREE.Vector3();
    for (let i = 0; i < COUNT; i += 1) {
      system.heads.getMatrixAt(i, headM);
      hats.getMatrixAt(i, hatM);
      expect(hatM.elements).toEqual(headM.elements);

      // In the world the hat's lowest point is at the head top (walking bob included)
      bottom.set(0, hats.geometry.boundingBox!.min.y, 0).applyMatrix4(hatM);
      headTop.set(0, HEAD_TOP_Y, 0).applyMatrix4(headM);
      expect(Math.abs(bottom.y - headTop.y)).toBeLessThan(0.05);
    }
  });

  it("builds no hat with the default theme", () => {
    const system = build(defaultTheme);
    expect(system.hatMesh).toBeNull();
    const meshes = system.group.children.filter((c) => c instanceof THREE.InstancedMesh);
    expect(meshes).toHaveLength(5);
  });
});
