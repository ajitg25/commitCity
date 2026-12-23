import { describe, expect, it } from "vitest";
import look from "@/tests/fixtures/defaultLook.json";
import {
  HAIR_COLORS,
  PANTS_COLORS,
  SHIRT_COLORS,
  SKIN_TONES,
  pedestrianColorsForSeed,
} from "@/game/entities/Pedestrian";

describe("pedestrian colours", () => {
  it("keeps today's palettes", () => {
    expect([...SHIRT_COLORS]).toEqual(look.pedestrian.shirt);
    expect([...PANTS_COLORS]).toEqual(look.pedestrian.pants);
    expect([...SKIN_TONES]).toEqual(look.pedestrian.skin);
    expect([...HAIR_COLORS]).toEqual(look.pedestrian.hair);
  });

  it("records today's choices for a few seeds", () => {
    expect(pedestrianColorsForSeed(1)).toEqual({
      shirt: "#a78bfa", skin: "#f5d0b0", hair: "#a9743a", pants: "#3f3f46",
    });
    expect(pedestrianColorsForSeed(42)).toEqual({
      shirt: "#a78bfa", skin: "#d29a6a", hair: "#8a8a8a", pants: "#78716c",
    });
    expect(pedestrianColorsForSeed(2026)).toEqual({
      shirt: "#4ade80", skin: "#e8b48a", hair: "#d9b86c", pants: "#44403c",
    });
    expect(pedestrianColorsForSeed("gitropolis")).toEqual({
      shirt: "#14b8a6", skin: "#52331f", hair: "#6b4423", pants: "#1e3a8a",
    });
  });
});
