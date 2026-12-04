import { describe, expect, it } from "vitest";
import {
  computeLongestStreak,
  parsePublicContributionCalendarHtml,
} from "@/lib/github/contributions";

describe("GitHub public contribution calendar parser", () => {
  it("parses total contributions, dates, counts, levels, and streak cleanly", () => {
    const sampleHtml = `
      <h2 id="js-contribution-activity-description">1,245 contributions in 2026</h2>
      <td data-date="2026-03-01" id="cell-1" data-level="0"></td>
      <tool-tip for="cell-1">No contributions on March 1st.</tool-tip>
      <td data-date="2026-03-02" id="cell-2" data-level="2"></td>
      <tool-tip for="cell-2">5 contributions on March 2nd.</tool-tip>
      <td data-date="2026-03-03" id="cell-3" data-level="4"></td>
      <tool-tip for="cell-3">18 contributions on March 3rd.</tool-tip>
    `;

    const parsed = parsePublicContributionCalendarHtml(sampleHtml);
    expect(parsed).not.toBeNull();
    expect(parsed!.totalContributions).toBe(1245);
    expect(parsed!.days).toEqual([
      { date: "2026-03-01", count: 0, level: 0 },
      { date: "2026-03-02", count: 5, level: 2 },
      { date: "2026-03-03", count: 18, level: 4 },
    ]);
    expect(computeLongestStreak(parsed!.days)).toBe(2);
  });
});
