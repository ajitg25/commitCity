import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HAPTIC_PATTERNS,
  getRouteLoadingLabel,
  triggerHaptic,
} from "@/lib/ux/haptics";

describe("UX haptics & navigation feedback helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false safely when navigator.vibrate is unavailable", () => {
    vi.stubGlobal("navigator", {});
    expect(triggerHaptic("light")).toBe(false);
  });

  it("invokes navigator.vibrate with preset patterns when supported", () => {
    const vibrate = vi.fn().mockReturnValue(true);
    vi.stubGlobal("navigator", { vibrate });

    expect(triggerHaptic("light")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.light);

    expect(triggerHaptic("select")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.select);

    expect(triggerHaptic("success")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.success);
  });

  it("handles navigator.vibrate errors gracefully", () => {
    const vibrate = vi.fn(() => {
      throw new Error("Blocked");
    });
    vi.stubGlobal("navigator", { vibrate });

    expect(triggerHaptic("medium")).toBe(false);
  });

  it("maps internal routes to contextual loading labels", () => {
    expect(getRouteLoadingLabel("/world")).toBe("Entering 3D Metropolis...");
    expect(getRouteLoadingLabel("/world?focus=torvalds")).toBe(
      "Entering 3D Metropolis..."
    );
    expect(getRouteLoadingLabel("/leaderboard")).toBe(
      "Loading Global Rankings..."
    );
    expect(getRouteLoadingLabel("/github-wrapped-2026")).toBe(
      "Loading 2026 Wrap..."
    );
    expect(getRouteLoadingLabel("/developer/ajitg25")).toBe(
      "Building Developer Tower..."
    );
    expect(getRouteLoadingLabel("/")).toBe("Loading Gitropolis...");
  });
});
