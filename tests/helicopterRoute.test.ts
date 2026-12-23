import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import { CityHelicopter } from "@/game/entities/CityHelicopter";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/tests/fixtures/mockDevelopers";

/** Recorded before the route was shared with Santa's sleigh: the helicopter must keep flying exactly here. */
const RECORDED: Record<number, number[][]> = {
  5: [[55.884,39.517,-2.298],[13.884,74.238,36.693],[-43.791,42.984,-3.729],[48.998,31.294,-26.208],[-4.64,82.268,37.183]],
  60: [[80.854,74.81,-3.354],[44.885,74.88,54.997],[-68.254,74.59,2.211],[23.441,74.834,-33.664],[-38.474,74.628,44.318]],
};

describe("helicopter route", () => {
  for (const count of [5, 60]) {
    it(`is unchanged (${count} developers)`, () => {
      const world = generateCityWorld({ cityId: "global", developers: getMockDevelopersForCity("global", count) });
      const helicopter = new CityHelicopter(world, new ResourceManager());
      const seen = [0, 7, 23, 41, 66].map((t) => {
        helicopter.update(0, t);
        return helicopter.group.position.toArray().map((v) => Number(v.toFixed(3)));
      });
      expect(seen).toEqual(RECORDED[count]);
    });
  }
});
