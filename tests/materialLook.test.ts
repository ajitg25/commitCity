import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResourceManager } from "@/game/core/ResourceManager";
import type { CityTheme } from "@/game/themes/CityTheme";
import { defaultTheme } from "@/game/themes/defaultTheme";
import { lookParams } from "@/game/themes/materialLook";
import { WorldEnvironment } from "@/game/world/Environment";

/** A theme that sets only colours: every optional MaterialLook field is left out. */
const sparse: CityTheme = {
  ...defaultTheme,
  environment: {
    ...defaultTheme.environment,
    ocean: { color: "#123456" },
    seawall: { color: "#223344" },
    grassApron: { color: "#334455" },
    hill: { color: "#445566" },
    cloud: { color: "#556677" },
  },
};

afterEach(() => vi.restoreAllMocks());

describe("lookParams", () => {
  it("leaves out fields the look does not set", () => {
    expect(lookParams({})).toEqual({});
    expect(lookParams({ color: "#fff" })).toEqual({ color: "#fff" });
    const full = lookParams({ color: "#fff", roughness: 0.5, metalness: 0, emissive: "#000", emissiveIntensity: 1, opacity: 1 });
    expect(Object.keys(full).sort()).toEqual(["color", "emissive", "emissiveIntensity", "metalness", "opacity", "roughness"]);
    expect(Object.values(full).some((v) => v === undefined)).toBe(false);
  });
});

describe("themes that omit optional MaterialLook fields", () => {
  it("never pass undefined to three.js when building the environment", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const env = new WorldEnvironment(200, 7, new ResourceManager(), sparse);
    expect(warn).not.toHaveBeenCalled();
    expect(env.waterMaterial.color.getHexString()).toBe("123456");
    // Fields the theme left out keep three.js's own defaults
    expect(env.waterMaterial.roughness).toBe(1);
    expect(env.cloudMaterial.emissiveIntensity).toBe(1);
    expect(env.cloudMaterial.emissive.getHex()).toBe(0x000000);
  });

  it("builds the default environment with the values from the theme", () => {
    const env = new WorldEnvironment(200, 7, new ResourceManager(), defaultTheme);
    const o = defaultTheme.environment.ocean;
    expect(env.waterMaterial.roughness).toBe(o.roughness);
    expect(env.waterMaterial.metalness).toBe(o.metalness);
    expect(env.waterMaterial.color.getHexString()).toBe(new THREE.Color(o.color).getHexString());
    expect(env.cloudMaterial.emissiveIntensity).toBe(defaultTheme.environment.cloud.emissiveIntensity);
  });
});
