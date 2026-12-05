export type HapticPreset = "light" | "medium" | "select" | "success" | "warning";

export const HAPTIC_PATTERNS: Record<HapticPreset, number | number[]> = {
  light: 10,
  medium: 16,
  select: [10, 24, 14],
  success: [12, 36, 20],
  warning: [18, 40, 18],
};

/**
 * Triggers subtle device vibration when running in a browser that supports the
 * Web Vibration API. Safely no-ops on SSR and unsupported platforms (e.g. iOS Safari).
 */
export function triggerHaptic(preset: HapticPreset = "light"): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return false;
  }

  try {
    return navigator.vibrate(HAPTIC_PATTERNS[preset]);
  } catch {
    return false;
  }
}

/**
 * Returns a contextual loading message for internal Gitropolis route transitions.
 */
export function getRouteLoadingLabel(href: string): string {
  const path = href.split(/[?#]/)[0] || "/";
  if (path === "/world") return "Entering 3D Metropolis...";
  if (path === "/leaderboard") return "Loading Global Rankings...";
  if (path === "/stats") return "Loading 2026 City Statistics...";
  if (path === "/github-wrapped-2026") return "Loading 2026 Wrap...";
  if (path === "/developer-wrapped-2026") return "Loading Developer Wrapped 2026...";
  if (path === "/github-year-in-review") return "Loading GitHub Year in Review...";
  if (path === "/how-it-works") return "Loading Methodology...";
  if (path === "/data-and-privacy") return "Loading Data & Privacy...";
  if (path.startsWith("/developer/")) return "Building Developer Tower...";
  return "Loading Gitropolis...";
}
