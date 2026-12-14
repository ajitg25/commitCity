import { describe, expect, it } from "vitest";
import {
  guestAvatarDefaults,
  localAvatarFromProfile,
  sanitizeLocalAvatar,
} from "@/lib/residents/local";
import {
  cleanLinkedinUrl,
  cleanPortfolioUrl,
  cleanStatusEmoji,
  cleanStatusText,
  cleanStatusHours,
  cleanXHandle,
  defaultAvatarForUser,
  getPlazaSpot,
  getResidentSpot,
  isResidentArchetype,
  sanitizeResidentInput,
  xUrlFromHandle,
} from "@/lib/residents/rules";

describe("avatar archetypes", () => {
  it("accepts known archetypes only", () => {
    expect(isResidentArchetype("builder")).toBe(true);
    expect(isResidentArchetype("founder")).toBe(true);
    expect(isResidentArchetype("wizard")).toBe(false);
    expect(isResidentArchetype(null)).toBe(false);
  });
});

describe("status bubbles", () => {
  it("cleans and caps status text", () => {
    expect(cleanStatusText("  looking  for   users ")).toBe("looking for users");
    expect(cleanStatusText("a".repeat(80)).length).toBe(40);
    expect(cleanStatusText("bad\u0007glyph")).toBe("bad glyph");
    expect(cleanStatusText(7)).toBe("");
  });
  it("keeps one short emoji", () => {
    expect(cleanStatusEmoji("🚀")).toBe("🚀");
    expect(cleanStatusEmoji(" 👋 ")).toBe("👋");
    expect(cleanStatusEmoji("way too long an emoji run")).toBe("wa");
  });
  it("only accepts whitelisted expiry windows", () => {
    expect(cleanStatusHours(8)).toBe(8);
    expect(cleanStatusHours(999)).toBe(24);
  });
});

describe("social link exchange", () => {
  it("accepts only real LinkedIn profile URLs", () => {
    expect(cleanLinkedinUrl("https://linkedin.com/in/ajitg25")).toBe(
      "https://linkedin.com/in/ajitg25",
    );
    expect(cleanLinkedinUrl("https://www.linkedin.com/in/some-user/")).toBe(
      "https://www.linkedin.com/in/some-user",
    );
    expect(cleanLinkedinUrl("")).toBeNull();
    expect(cleanLinkedinUrl("http://linkedin.com/in/user")).toBe("invalid");
    expect(cleanLinkedinUrl("https://linkedin.com/company/acme")).toBe("invalid");
    expect(cleanLinkedinUrl("javascript:alert(1)")).toBe("invalid");
  });
  it("normalizes X handles", () => {
    expect(cleanXHandle("@unfiltered_ajit")).toBe("unfiltered_ajit");
    expect(cleanXHandle("")).toBeNull();
    expect(cleanXHandle("not a handle")).toBe("invalid");
    expect(xUrlFromHandle("unfiltered_ajit")).toBe(
      "https://x.com/unfiltered_ajit",
    );
    expect(xUrlFromHandle(null)).toBeNull();
  });
  it("accepts only plain https portfolio URLs", () => {
    expect(cleanPortfolioUrl("https://ajit.dev")).toMatch(/^https:\/\/ajit\.dev/);
    expect(cleanPortfolioUrl("http://ajit.dev")).toBe("invalid");
    expect(cleanPortfolioUrl("https://user:pass@ajit.dev")).toBe("invalid");
    expect(cleanPortfolioUrl("not-a-url")).toBe("invalid");
    expect(cleanPortfolioUrl("")).toBeNull();
  });
});

describe("avatar updates", () => {
  it("sanitizes a full valid update", () => {
    const result = sanitizeResidentInput({
      archetype: "designer",
      shirtColor: "#60A5FA",
      statusText: "open to collab",
      statusEmoji: "🤝",
      statusHours: 8,
      xHandle: "ajit",
      linkedinUrl: "",
      portfolioUrl: "https://ajit.dev",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.patch.archetype).toBe("designer");
      expect(result.patch.shirtColor).toBe("#60a5fa");
      expect(result.patch.statusText).toBe("open to collab");
      expect(result.patch.linkedinUrl).toBeNull();
      expect(result.patch.xHandle).toBe("ajit");
    }
  });
  it("clears the status when the text is emptied", () => {
    const result = sanitizeResidentInput({ statusText: "   " });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.patch.statusText).toBeNull();
      expect(result.patch.statusEmoji).toBeNull();
    }
  });
  it("rejects bad colours, archetypes and links with a reason", () => {
    expect(sanitizeResidentInput({ archetype: "wizard" }).ok).toBe(false);
    expect(sanitizeResidentInput({ shirtColor: "red" }).ok).toBe(false);
    expect(sanitizeResidentInput({ portfolioUrl: "ftp://x" }).ok).toBe(false);
    expect(sanitizeResidentInput(null).ok).toBe(false);
  });
});

describe("device-local guest avatars", () => {
  it("sanitizes unknown stored JSON into a safe config", () => {
    const config = sanitizeLocalAvatar({
      archetype: "designer",
      shirtColor: "#60a5fa",
      hairColor: "#1f1a17",
      skinColor: "#e8b48a",
      username: "ajitg25",
      statusText: "  roaming   the streets ",
      statusEmoji: "🚶",
    });
    expect(config).not.toBeNull();
    expect(config!.archetype).toBe("designer");
    expect(config!.username).toBe("ajitg25");
    expect(config!.statusText).toBe("roaming the streets");
    expect(config!.statusEmoji).toBe("🚶");
  });

  it("falls back to safe defaults and drops unsafe values", () => {
    const config = sanitizeLocalAvatar({
      archetype: "wizard",
      shirtColor: "red",
      statusText: "",
      username: "not valid!!",
    });
    expect(config!.archetype).toBe("builder");
    expect(config!.shirtColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(config!.username).toBeNull();
    expect(config!.statusText).toBeNull();
    expect(sanitizeLocalAvatar(null)).toBeNull();
    expect(sanitizeLocalAvatar("junk")).toBeNull();
  });

  it("keeps guest defaults stable and visible-ready", () => {
    const defaults = guestAvatarDefaults();
    expect(defaults).toEqual(guestAvatarDefaults());
    expect(defaults.shirtColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(defaults.username).toBeNull();
    expect(defaults.statusText).toBeNull();
  });

  it("maps a linked server profile onto the local shape", () => {
    expect(localAvatarFromProfile(null)).toBeNull();
    const mapped = localAvatarFromProfile({
      githubId: 1,
      username: "ajitg25",
      avatarUrl: "https://avatars.githubusercontent.com/u/0",
      archetype: "founder",
      shirtColor: "#fde047",
      hairColor: "#3b2a20",
      skinColor: "#d29a6a",
      statusEmoji: "🚀",
      statusText: "launching",
      linkedinUrl: null,
      xUrl: null,
      portfolioUrl: null,
      statusExpiresAt: null,
    });
    expect(mapped!.username).toBe("ajitg25");
    expect(mapped!.archetype).toBe("founder");
    expect(mapped!.statusText).toBe("launching");
  });
});

describe("default avatars and city spots", () => {
  it("derives a stable starter avatar from the GitHub id", () => {
    const a = defaultAvatarForUser(12345, "ajitg25");
    const b = defaultAvatarForUser(12345, "ajitg25");
    expect(a).toEqual(b);
    expect(a.archetype).toBe(a.archetype);
    expect(a.shirtColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(a.statusText).toBeNull();
    expect(a.xUrl).toBeNull();
  });
  it("places residents deterministically around their own tower", () => {
    const tower = { worldX: 40, worldZ: -30 };
    const spot = getResidentSpot(tower, 5);
    const again = getResidentSpot(tower, 5);
    expect(spot).toEqual(again);
    const other = getResidentSpot(tower, 6);
    expect(other.x).not.toBe(spot.x);
    expect(Math.abs(spot.x - tower.worldX)).toBeLessThanOrEqual(12.25);
    expect(Math.abs(spot.z - tower.worldZ)).toBeLessThanOrEqual(12.25);
  });
  it("falls back to a plaza spot when the tower is missing", () => {
    const spot = getPlazaSpot(3);
    expect(Math.hypot(spot.x, spot.z)).toBeGreaterThan(20);
    expect(getPlazaSpot(3)).toEqual(getPlazaSpot(3));
  });
});
