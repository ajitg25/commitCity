import { describe, expect, it } from "vitest";
import look from "@/tests/fixtures/defaultLook.json";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { christmasTheme } from "@/game/themes/christmasTheme";
import { getTheme } from "@/game/themes";
import { SKIN_TONES } from "@/game/entities/Pedestrian";
import { resolveTheme } from "@/game/themes/resolveTheme";

describe("defaultTheme", () => {
  it("equals the locked fixture", () => {
    expect(defaultTheme.materials).toEqual(look.materials);
    expect(defaultTheme.lighting).toEqual(look.lighting);
    expect(defaultTheme.environment).toEqual(look.environment);
    const { skin: _skin, ...pedestrian } = look.pedestrian;
    expect(defaultTheme.pedestrian).toEqual(pedestrian);
  });

  it("builds no hats or snow caps", () => {
    expect(defaultTheme.features).toEqual({ santaHats: false, snowCaps: false, fallingSnow: false, treeSnow: false, treeLights: false, plazaTree: false, stringLights: false, santaSleigh: false });
  });
});

describe("resolveTheme", () => {
  const at = (m: number, d: number) => new Date(2026, m - 1, d, 12);
  it("follows the calendar", () => {
    expect(resolveTheme(at(12, 14))).toBe("default");
    expect(resolveTheme(at(12, 15))).toBe("christmas");
    expect(resolveTheme(at(12, 31))).toBe("christmas");
    expect(resolveTheme(at(1, 1))).toBe("christmas");
    expect(resolveTheme(at(1, 6))).toBe("christmas");
    expect(resolveTheme(at(1, 7))).toBe("default");
  });

  it("lets the link win in both directions", () => {
    const christmas = new URLSearchParams("theme=christmas");
    const normal = new URLSearchParams("theme=default");
    expect(resolveTheme(at(7, 1), christmas)).toBe("christmas");
    expect(resolveTheme(at(12, 25), normal)).toBe("default");
    expect(resolveTheme(at(12, 25), new URLSearchParams("theme=bogus"))).toBe("christmas");
  });
});

describe("christmasTheme", () => {
  it("is colder, snowier and warmer-lit than the default, with hats and snow on", () => {
    expect(getTheme("christmas")).toBe(christmasTheme);
    expect(getTheme("default")).toBe(defaultTheme);
    expect(christmasTheme.name).toBe("christmas");
    expect(christmasTheme.features).toEqual({ santaHats: true, snowCaps: true, fallingSnow: true, treeSnow: true, treeLights: true, plazaTree: true, stringLights: true, santaSleigh: true });
    expect(christmasTheme.materials.ground.color).not.toBe(defaultTheme.materials.ground.color);
    expect(christmasTheme.materials.parkGrass.color).not.toBe(defaultTheme.materials.parkGrass.color);
    expect(christmasTheme.lighting.fog.color).not.toBe(defaultTheme.lighting.fog.color);
    expect(christmasTheme.lighting.dayTop).not.toBe(defaultTheme.lighting.dayTop);
    expect(christmasTheme.materials.lampBulb.emissive).not.toBe(defaultTheme.materials.lampBulb.emissive);
  });

  it("has no skin tones to change", () => {
    expect(Object.keys(christmasTheme.pedestrian)).not.toContain("skin");
    expect(SKIN_TONES).toEqual(look.pedestrian.skin);
  });
});
