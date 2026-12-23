import { describe, expect, it } from "vitest";
import { resolveTheme } from "@/game/themes";
import { SEASON_SCRIPT } from "@/lib/season/christmas";

/** Runs the pre-paint script against a fake page and says which look it picked. */
function seasonFor(date: Date, search: string): string {
  const dataset: Record<string, string> = {};
  class FakeDate {
    getMonth = () => date.getMonth();
    getDate = () => date.getDate();
  }
  new Function("location", "document", "Date", SEASON_SCRIPT)({ search }, { documentElement: { dataset } }, FakeDate);
  return dataset.season ?? "default";
}

describe("Christmas page look", () => {
  it("follows the same dates and links as the 3D city", () => {
    for (let day = 0; day < 365; day += 1) {
      const date = new Date(2026, 0, 1 + day, 12);
      for (const search of ["", "?theme=christmas", "?theme=default", "?theme=other&focus=x"]) {
        expect(seasonFor(date, search)).toBe(resolveTheme(date, new URLSearchParams(search)));
      }
    }
  });
});
