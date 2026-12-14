import { describe, expect, it } from "vitest";
import {
  accountAgeDays,
  cleanMessageBody,
  containsLink,
  dmRoom,
  dmPartnerFromRoom,
  parseDmRoom,
  parseRoom,
  safeNextPath,
  towerRoom,
} from "@/lib/chat/rules";

describe("chat rooms", () => {
  it("builds lowercase tower rooms", () => {
    expect(towerRoom("@Torvalds")).toBe("tower:torvalds");
  });

  it("parses global and tower rooms", () => {
    expect(parseRoom("global")).toEqual({ kind: "global" });
    expect(parseRoom("tower:sai-sahith7")).toEqual({ kind: "tower", username: "sai-sahith7" });
  });

  it("builds and parses DM rooms (participants sorted)", () => {
    expect(dmRoom("ajitg25", "torvalds")).toBe("dm:ajitg25:torvalds");
    expect(dmRoom("torvalds", "ajitg25")).toBe("dm:ajitg25:torvalds");
    expect(parseRoom("dm:ajitg25:torvalds")).toEqual({
      kind: "dm",
      userA: "ajitg25",
      userB: "torvalds",
    });
    expect(parseDmRoom("dm:same:same")).toBeNull();
  });

  it("resolves the dm partner from a room name", () => {
    expect(dmPartnerFromRoom("dm:ajitg25:torvalds", "ajitg25")).toBe("torvalds");
    expect(dmPartnerFromRoom("dm:ajitg25:torvalds", "torvalds")).toBe("ajitg25");
    expect(dmPartnerFromRoom("global", "ajitg25")).toBeNull();
  });

  it("rejects unknown or malformed rooms", () => {
    expect(parseRoom("")).toBeNull();
    expect(parseRoom("random")).toBeNull();
    expect(parseRoom("tower:")).toBeNull();
    expect(parseRoom("tower:Torvalds")).toBeNull();
    expect(parseRoom("tower:-bad")).toBeNull();
    expect(parseRoom("tower:a--b")).toBeNull();
    expect(parseRoom(`tower:${"a".repeat(40)}`)).toBeNull();
  });
});

describe("message bodies", () => {
  it("trims, strips control characters and collapses blank lines", () => {
    expect(cleanMessageBody("  hi\u0007 there\n\n\n\nbye  ")).toBe("hi there\n\nbye");
    expect(cleanMessageBody(42)).toBe("");
  });

  it("detects links", () => {
    expect(containsLink("see https://x.com")).toBe(true);
    expect(containsLink("go to www.spam.test")).toBe(true);
    expect(containsLink("buy at cheap-stuff.xyz now")).toBe(true);
    expect(containsLink("nice tower, 3.5m taller than mine")).toBe(false);
    expect(containsLink("congrats on #1!")).toBe(false);
  });
});

describe("account age", () => {
  it("returns days since creation, or null when unknown", () => {
    const now = Date.parse("2026-12-11T00:00:00Z");
    expect(accountAgeDays("2026-12-01T00:00:00Z", now)).toBe(10);
    expect(accountAgeDays(null, now)).toBeNull();
    expect(accountAgeDays("not a date", now)).toBeNull();
  });
});

describe("post-login redirect", () => {
  it("only allows paths on this site", () => {
    expect(safeNextPath("/developer/torvalds/2026")).toBe("/developer/torvalds/2026");
    expect(safeNextPath("/leaderboard?page=2")).toBe("/leaderboard?page=2");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath("https://evil.test")).toBe("/");
    expect(safeNextPath("//evil.test")).toBe("/");
    expect(safeNextPath("/\\evil.test")).toBe("/");
  });
});
