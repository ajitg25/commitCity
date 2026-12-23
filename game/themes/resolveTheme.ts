import type { ThemeName } from "./CityTheme";

type SearchParamsLike = { get(name: string): string | null } | null | undefined;

/**
 * Christmas runs Dec 15 to Jan 6 inclusive, across New Year. Uses the date's local
 * calendar day. ?theme=christmas or ?theme=default always wins over the date.
 */
export function resolveTheme(date: Date, searchParams?: SearchParamsLike): ThemeName {
  const forced = searchParams?.get("theme");
  if (forced === "christmas" || forced === "default") return forced;

  const month = date.getMonth(); // 0 = January
  const day = date.getDate();
  if (month === 11 && day >= 15) return "christmas";
  if (month === 0 && day <= 6) return "christmas";
  return "default";
}
