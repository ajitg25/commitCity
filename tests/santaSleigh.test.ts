import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { CityHelicopter } from "@/game/entities/CityHelicopter";
import { REINDEER_TEAM, SPARKLES, SantaSleigh } from "@/game/entities/SantaSleigh";
import { buildFlightRoute, routePositionAt } from "@/game/entities/flightRoute";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getTowerSummitPosition } from "@/game/rendering/CrownMarker";
import type { CityMaterialSet } from "@/game/rendering/Materials";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", 60) });

function build() {
  const materials = {} as CityMaterialSet;
  const sleigh = new SantaSleigh(world, materials, new ResourceManager());
  return { sleigh, materials };
}

const reindeerAt = (sleigh: SantaSleigh, index: number): THREE.Vector3 => {
  const matrix = new THREE.Matrix4();
  (sleigh.group.getObjectByName("Reindeer") as THREE.InstancedMesh).getMatrixAt(index, matrix);
  return new THREE.Vector3().setFromMatrixPosition(matrix).add(sleigh.group.position);
};

describe("Santa's sleigh", () => {
  it("is pulled by eight reindeer in pairs with Rudolph in front, drawn as instances", () => {
    const { sleigh } = build();
    expect(REINDEER_TEAM).toHaveLength(9);
    const lead = REINDEER_TEAM[8];
    expect(lead.side).toBe(0);
    expect(REINDEER_TEAM.slice(0, 8).every((slot) => slot.ahead < lead.ahead)).toBe(true);
    for (const name of ["Reindeer", "ReindeerFrontLegs", "ReindeerBackLegs"]) {
      const mesh = sleigh.group.getObjectByName(name);
      expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
      expect((mesh as THREE.InstancedMesh).count).toBe(9);
    }
  });

  it("flies the shared route with the team ahead of it", () => {
    const { sleigh } = build();
    const route = buildFlightRoute(world);
    for (const t of [0, 13, 37, 80]) {
      sleigh.update(0.016, t);
      const expected = routePositionAt(route, t * 12, new THREE.Vector3());
      expect(Math.hypot(sleigh.group.position.x - expected.x, sleigh.group.position.z - expected.z)).toBeLessThan(0.01);
      const further = routePositionAt(route, t * 12 + 1, new THREE.Vector3()).sub(expected).setY(0);
      expect(reindeerAt(sleigh, 0).sub(sleigh.group.position).setY(0).dot(further)).toBeGreaterThan(0);
    }
  });

  it("keeps the sleigh and every reindeer above any tower below them", () => {
    const { sleigh } = build();
    for (let t = 0; t < 120; t += 1.5) {
      sleigh.update(0.016, t);
      const spots = [sleigh.group.position.clone(), ...REINDEER_TEAM.map((_, i) => reindeerAt(sleigh, i))];
      for (const tower of world.towers) {
        const summit = getTowerSummitPosition(tower).y;
        for (const spot of spots) {
          if (Math.hypot(spot.x - tower.worldX, spot.z - tower.worldZ) < 8) expect(spot.y - 1.6).toBeGreaterThan(summit);
        }
      }
    }
  });

  it("registers its lights, nose and sparkles for the day and night fade, with no broken values", () => {
    const { sleigh, materials } = build();
    expect(materials.festive?.glows).toHaveLength(3);
    sleigh.update(0.016, 25);
    const sparkles = sleigh.group.getObjectByName("SleighSparkles") as THREE.Points;
    expect(sparkles.geometry.getAttribute("position").count).toBe(SPARKLES);
    for (const name of ["position", "glowFade"]) {
      expect([...sparkles.geometry.getAttribute(name).array].every(Number.isFinite)).toBe(true);
    }
  });

  it("can stand in for the helicopter when hovering", () => {
    const { sleigh } = build();
    const helicopter = new CityHelicopter(world, new ResourceManager());
    expect(sleigh.getPickableMeshes()).toHaveLength(helicopter.getPickableMeshes().length);
  });
});
