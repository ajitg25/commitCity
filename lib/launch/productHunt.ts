export const PRODUCT_HUNT_URL = "https://www.producthunt.com/products/gitropolis";

/** Launch-week banner window. Product Hunt days start at 00:00 Pacific (08:00 UTC). */
const LAUNCH_BANNER_START = Date.parse("2026-12-16T08:00:00Z");
const LAUNCH_BANNER_END = Date.parse("2026-12-23T08:00:00Z");

export function isProductHuntLaunchWeek(now: number = Date.now()): boolean {
  return now >= LAUNCH_BANNER_START && now < LAUNCH_BANNER_END;
}
