/**
 * Pure avatar rules shared by the API, the avatar studio UI and the engine.
 * Nothing here touches Supabase, so unit tests run without configuration.
 */

import type {
  ResidentArchetype,
  ResidentProfile,
} from "@/types/resident";

export const MAX_RESIDENTS_RENDERED = 40;
export const STATUS_MAX_CHARS = 40;
/** Status bubbles fade after this many hours at most. */
export const STATUS_HOUR_CHOICES = [1, 8, 24, 168] as const;
export const MAX_LINK_LENGTH = 300;

export interface ArchetypeSpec {
  id: ResidentArchetype;
  label: string;
  emoji: string;
  blurb: string;
}

export const RESIDENT_ARCHETYPES: readonly ArchetypeSpec[] = [
  {
    id: "builder",
    label: "Builder",
    emoji: "🛠️",
    blurb: "Ships side projects from a rooftop workshop.",
  },
  {
    id: "founder",
    label: "Founder",
    emoji: "🚀",
    blurb: "Hanging out near the launch plaza.",
  },
  {
    id: "designer",
    label: "Designer",
    emoji: "🎨",
    blurb: "Colour-matched to their own palette.",
  },
  {
    id: "shipper",
    label: "Shipper",
    emoji: "📦",
    blurb: "Deploys on Fridays without fear.",
  },
  {
    id: "reviewer",
    label: "Reviewer",
    emoji: "🔍",
    blurb: "Always near someone else's tower.",
  },
  {
    id: "architect",
    label: "Architect",
    emoji: "📐",
    blurb: "Draws the skyline before it exists.",
  },
] as const;

const ARCHETYPE_IDS = new Set<string>(RESIDENT_ARCHETYPES.map((a) => a.id));

export function isResidentArchetype(value: unknown): value is ResidentArchetype {
  return typeof value === "string" && ARCHETYPE_IDS.has(value);
}

export function archetypeSpec(id: ResidentArchetype): ArchetypeSpec {
  return RESIDENT_ARCHETYPES.find((a) => a.id === id) ?? RESIDENT_ARCHETYPES[0];
}

/** Colour presets offered in the avatar studio (mirrors the pedestrian palette). */
export const SHIRT_COLORS = [
  "#f8fafc",
  "#fde047",
  "#60a5fa",
  "#f472b6",
  "#4ade80",
  "#fb923c",
  "#a78bfa",
  "#ef4444",
  "#14b8a6",
  "#64748b",
] as const;

export const HAIR_COLORS = [
  "#1f1a17",
  "#3b2a20",
  "#6b4423",
  "#a9743a",
  "#d9b86c",
  "#8a8a8a",
  "#9b2c2c",
] as const;

export const SKIN_COLORS = [
  "#f5d0b0",
  "#e8b48a",
  "#d29a6a",
  "#a8714a",
  "#7a4b2f",
  "#52331f",
] as const;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function cleanHexColor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase();
  return HEX_COLOR.test(value) ? value : null;
}

export function isHexColor(raw: unknown): boolean {
  return cleanHexColor(raw) !== null;
}

/** Strips control characters and collapses whitespace, capped at STATUS_MAX_CHARS. */
export function cleanStatusText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, STATUS_MAX_CHARS).join("");
}

/** Keeps a single emoji-ish glyph (up to 8 UTF-16 code units). */
export function cleanStatusEmoji(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = Array.from(raw.trim()).slice(0, 2).join("");
  if (trimmed.length > 8) return "";
  return trimmed;
}

export function cleanStatusHours(raw: unknown): number {
  const value = Number(raw);
  const choice = (STATUS_HOUR_CHOICES as readonly number[]).find(
    (h) => h === value,
  );
  return choice ?? 24;
}

const LINKEDIN_PROFILE =
  /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9][A-Za-z0-9\-_%]{0,96}\/?$/i;

export function cleanLinkedinUrl(raw: unknown): string | null | "invalid" {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "string") return "invalid";
  const value = raw.trim();
  if (value.length === 0) return null;
  if (!LINKEDIN_PROFILE.test(value)) return "invalid";
  return value.replace(/\/+$/, "");
}

const X_HANDLE = /^[A-Za-z0-9_]{1,20}$/;

export function cleanXHandle(raw: unknown): string | null | "invalid" {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "string") return "invalid";
  const handle = raw.trim().replace(/^@/, "");
  if (handle.length === 0) return null;
  if (!X_HANDLE.test(handle)) return "invalid";
  return handle;
}

export function xUrlFromHandle(handle: string | null): string | null {
  return handle ? `https://x.com/${handle}` : null;
}

/** Any https URL with a plausible host and no embedded credentials. */
export function cleanPortfolioUrl(raw: unknown): string | null | "invalid" {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "string") return "invalid";
  const value = raw.trim();
  if (value.length === 0) return null;
  if (value.length > MAX_LINK_LENGTH) return "invalid";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "invalid";
  }
  if (url.protocol !== "https:") return "invalid";
  if (url.username || url.password) return "invalid";
  if (!url.hostname || !url.hostname.includes(".")) return "invalid";
  return url.toString();
}

export interface ResidentPatch {
  archetype?: ResidentArchetype;
  shirtColor?: string;
  hairColor?: string;
  skinColor?: string;
  statusEmoji?: string | null;
  statusText?: string | null;
  /** Hours until the status bubble expires (only read when a status is set). */
  statusHours?: number;
  linkedinUrl?: string | null;
  xHandle?: string | null;
  portfolioUrl?: string | null;
}

export type SanitizeResult =
  | { ok: true; patch: ResidentPatch }
  | { ok: false; error: string };

/**
 * Validates an avatar update from the browser. Empty strings clear a field,
 * missing fields are left untouched (the route merges them with stored state).
 */
export function sanitizeResidentInput(raw: unknown): SanitizeResult {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, error: "Invalid request." };
  }
  const input = raw as Record<string, unknown>;
  const patch: ResidentPatch = {};

  if (input.archetype !== undefined) {
    if (!isResidentArchetype(input.archetype)) {
      return { ok: false, error: "Unknown avatar archetype." };
    }
    patch.archetype = input.archetype;
  }

  for (const key of ["shirtColor", "hairColor", "skinColor"] as const) {
    const value = input[key];
    if (value === undefined) continue;
    const color = cleanHexColor(value);
    if (!color) {
      return { ok: false, error: "Colours must look like #aabbcc." };
    }
    patch[key] = color;
  }

  if (input.statusText !== undefined) {
    const text = cleanStatusText(input.statusText);
    const emoji =
      input.statusEmoji === undefined ? undefined : cleanStatusEmoji(input.statusEmoji);
    if (text.length === 0) {
      patch.statusText = null;
      patch.statusEmoji = null;
    } else {
      patch.statusText = text;
      patch.statusEmoji = emoji && emoji.length > 0 ? emoji : "💬";
      patch.statusHours = cleanStatusHours(input.statusHours);
    }
  }

  if (input.linkedinUrl !== undefined) {
    const linkedin = cleanLinkedinUrl(input.linkedinUrl);
    if (linkedin === "invalid") {
      return { ok: false, error: "LinkedIn links must be https://linkedin.com/in/…" };
    }
    patch.linkedinUrl = linkedin;
  }

  if (input.xHandle !== undefined) {
    const handle = cleanXHandle(input.xHandle);
    if (handle === "invalid") {
      return { ok: false, error: "X handles can use letters, numbers and underscores." };
    }
    patch.xHandle = handle;
  }

  if (input.portfolioUrl !== undefined) {
    const portfolio = cleanPortfolioUrl(input.portfolioUrl);
    if (portfolio === "invalid") {
      return { ok: false, error: "Portfolio links must be plain https URLs." };
    }
    patch.portfolioUrl = portfolio;
  }

  return { ok: true, patch };
}

/** Stable FNV-1a hash so the same GitHub id always gets the same default look. */
export function hashResidentSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[(seed + salt * 7919) % list.length];
}

/**
 * Deterministic starter avatar for a first-time resident: same GitHub id always
 * maps to the same archetype and colours until they customise it.
 */
export function defaultAvatarForUser(
  githubId: number,
  username = "",
): Omit<ResidentProfile, "githubId" | "username" | "avatarUrl" | "statusExpiresAt"> {
  const seed = hashResidentSeed(`${githubId}:${username.toLowerCase()}`);
  return {
    archetype: pick(RESIDENT_ARCHETYPES, seed, 1).id,
    shirtColor: pick(SHIRT_COLORS, seed, 2),
    hairColor: pick(HAIR_COLORS, seed, 3),
    skinColor: pick(SKIN_COLORS, seed, 4),
    statusEmoji: null,
    statusText: null,
    linkedinUrl: null,
    xUrl: null,
    portfolioUrl: null,
  };
}

export interface ResidentSpot {
  x: number;
  z: number;
  /** Y rotation so the avatar (which faces +Z) looks toward its tower. */
  facing: number;
}

/**
 * Deterministic sidewalk spot around a resident's own tower. 12 angles around
 * the plot keep neighbours apart without any multiplayer negotiation.
 */
export function getResidentSpot(
  tower: { worldX: number; worldZ: number },
  seed: number,
): ResidentSpot {
  const angleIndex = seed % 12;
  const angle = (angleIndex / 12) * Math.PI * 2;
  const radius = 7 + (seed % 4) * 1.75;
  const x = tower.worldX + Math.cos(angle) * radius;
  const z = tower.worldZ + Math.sin(angle) * radius;
  const facing = Math.atan2(tower.worldX - x, tower.worldZ - z);
  return { x, z, facing };
}

/** Plaza fallback for residents whose tower is not in the rendered city yet. */
export function getPlazaSpot(seed: number): ResidentSpot {
  const angle = ((seed % 24) / 24) * Math.PI * 2;
  const radius = 26 + (seed % 6) * 4;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    facing: angle + Math.PI,
  };
}

/** Avatar pants tint, derived from the seed like the pedestrian crowd. */
export function pantsColorForSeed(seed: number): string {
  return pick(
    ["#1e293b", "#334155", "#1e3a8a", "#44403c", "#3f3f46"],
    seed,
    5,
  );
}
