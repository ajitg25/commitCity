import type { CityTheme, ThemeName } from "./CityTheme";
import { christmasTheme } from "./christmasTheme";
import { defaultTheme } from "./defaultTheme";

export type { CityTheme, ThemeName } from "./CityTheme";
export { christmasTheme } from "./christmasTheme";
export { defaultTheme } from "./defaultTheme";
export { resolveTheme } from "./resolveTheme";

/** Looks a theme up by name. */
export function getTheme(name: ThemeName): CityTheme {
  return name === "christmas" ? christmasTheme : defaultTheme;
}
