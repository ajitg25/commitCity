import { describe, expect, it } from "vitest";
import look from "@/tests/fixtures/defaultLook.json";
import { defaultTheme } from "@/game/themes/defaultTheme";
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
    expect(defaultTheme.features).toEqual({ santaHats: false, snowCaps: false });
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
