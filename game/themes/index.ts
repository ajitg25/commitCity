import type { CityTheme, ThemeName } from "./CityTheme";
import { defaultTheme } from "./defaultTheme";

export type { CityTheme, ThemeName } from "./CityTheme";
export { defaultTheme } from "./defaultTheme";
export { resolveTheme } from "./resolveTheme";

/** Looks a theme up by name. Christmas is added in Phase 3. */
export function getTheme(name: ThemeName): CityTheme {
  return defaultTheme;
}
