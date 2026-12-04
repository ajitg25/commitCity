import { CITIES } from "@/constants/cities";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import type { DeveloperProfile } from "@/types/developer";

const FIRST_PARTS = [
  "aarav", "maya", "kai", "elena", "rohan", "sora", "liam", "ananya", "mateo", "yuna",
  "devon", "priya", "noah", "hana", "vikram", "chloe", "lucas", "ishaan", "nina", "kenji",
  "tarun", "zara", "oliver", "meera", "felix", "kavya", "arjun", "claire", "hiro", "siddharth",
  "emily", "aditya", "freya", "nikhil", "tessa", "ren", "samir", "lauren", "kabir", "iris",
] as const;

const SECOND_PARTS = [
  "codes", "builds", "dev", "stack", "labs", "craft", "byte", "kernel", "pixel", "cloud",
  "forge", "rust", "script", "node", "ship", "grid", "logic", "loop", "matrix", "stream",
  "arch", "flux", "pulse", "spark", "git", "core", "mesh", "synth", "ops", "vortex",
] as const;

const LANGUAGES = [
  "TypeScript",
  "Rust",
  "Python",
  "Go",
  "C++",
  "Java",
  "Swift",
  "Kotlin",
  "Zig",
  "Elixir",
] as const;

const REPO_NOUNS = [
  "voxel-engine", "edge-kv", "query-planner", "shader-kit", "async-runtime",
  "city-sim", "type-graph", "tiny-db", "wasm-bridge", "mesh-router",
  "diff-tree", "canvas-fx", "cli-forge", "stream-sql", "spatial-index",
] as const;

const BIOS = [
  "Building distributed systems and developer tooling in the open.",
  "Graphics programmer exploring WebGL, procedural worlds, and compilers.",
  "Full-stack craftsperson obsessed with fast UIs and clean APIs.",
  "Open-source maintainer focused on databases, caching, and CLI ergonomics.",
  "Systems engineer shipping small, reliable libraries every week.",
  "Creative coder mixing shaders, generative geometry, and web architecture.",
] as const;

const AVATAR_PALETTES = [
  ["#0f172a", "#38bdf8", "#818cf8"],
  ["#1e1b4b", "#34d399", "#22d3ee"],
  ["#172554", "#fbbf24", "#f97316"],
  ["#3b0764", "#f472b6", "#c084fc"],
  ["#064e3b", "#6ee7b7", "#38bdf8"],
  ["#451a03", "#fb923c", "#fde047"],
] as const;

/**
 * Creates a crisp, deterministic inline SVG data-URI avatar so mock developer
 * cards always render reliably offline without network errors.
 */
export function createAvatarDataUri(username: string): string {
  const rng = new SeededRandom(hashString(`avatar:${username}`));
  const [bg, c1, c2] = rng.pick(AVATAR_PALETTES);
  const initials = username.slice(0, 2).toUpperCase();
  const shapeX = rng.int(12, 42);
  const shapeY = rng.int(12, 42);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="20" fill="${bg}"/>
    <circle cx="${shapeX}" cy="${shapeY}" r="28" fill="${c1}" fill-opacity="0.28"/>
    <circle cx="${96 - shapeX}" cy="${96 - shapeY}" r="24" fill="${c2}" fill-opacity="0.24"/>
    <text x="48" y="56" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700" font-size="28" fill="#f8fafc">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Generates a deterministic distribution of commit counts spanning all 5 tiers:
 * - ~25% Tier 1 (8 - 74 commits)
 * - ~28% Tier 2 (75 - 299 commits)
 * - ~25% Tier 3 (300 - 999 commits)
 * - ~14% Tier 4 (1000 - 2499 commits)
 * - ~8%  Tier 5 (2500 - 7800 commits)
 */
function sampleCommitCount(rng: SeededRandom, index: number): number {
  if (index === 0) return rng.int(5200, 7400);
  if (index === 1) return rng.int(3400, 4900);
  if (index === 2) return rng.int(2600, 3300);

  const roll = rng.next();
  if (roll < 0.25) return rng.int(8, 74);
  if (roll < 0.53) return rng.int(75, 299);
  if (roll < 0.78) return rng.int(300, 999);
  if (roll < 0.92) return rng.int(1000, 2499);
  return rng.int(2500, 6200);
}

const developerCache = new Map<string, DeveloperProfile[]>();

/**
 * Returns 124 deterministic sample developers for the requested city.
 * All records are explicitly tagged `dataQuality: "mock"`.
 */
export function getMockDevelopersForCity(
  cityId: string,
  count = 124
): DeveloperProfile[] {
  const cacheKey = `${cityId}:${count}`;
  const cached = developerCache.get(cacheKey);
  if (cached) return cached;

  const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  const rng = new SeededRandom(hashString(`mock-devs:${city.id}:${city.seed}`));
  const usedUsernames = new Set<string>();
  const developers: DeveloperProfile[] = [];

  for (let i = 0; i < count; i += 1) {
    let username = "";
    let attempts = 0;
    while (!username || usedUsernames.has(username)) {
      const first = rng.pick(FIRST_PARTS);
      const second = rng.pick(SECOND_PARTS);
      const suffix = attempts > 0 || rng.chance(0.35) ? `${rng.int(1, 99)}` : "";
      username = `${first}-${second}${suffix}`;
      attempts += 1;
    }
    usedUsernames.add(username);

    const displayName = username
      .split("-")
      .map((part) => part.replace(/\d+$/, ""))
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(" ");

    const publicCommits = sampleCommitCount(rng, i);
    const primaryLanguage = rng.pick(LANGUAGES);
    const topRepo = `${username}/${rng.pick(REPO_NOUNS)}`;
    const streakDays = Math.min(365, Math.max(2, Math.floor(Math.sqrt(publicCommits) * 1.9 + rng.int(1, 14))));

    developers.push({
      id: `dev-${city.code.toLowerCase()}-${String(i + 1).padStart(4, "0")}`,
      githubUserId: 10_000_000 + hashString(username) % 89_000_000,
      username,
      displayName: displayName || username,
      avatarUrl: createAvatarDataUri(username),
      profileUrl: `https://github.com/${username}`,
      bio: rng.pick(BIOS),
      cityId: city.id,
      cityName: city.name,
      country: city.country,
      year: 2026,
      publicCommits,
      dataQuality: "mock",
      primaryLanguage,
      topRepo,
      streakDays,
      lastSyncedAt: "2026-12-01T00:00:00.000Z",
    });
  }

  developerCache.set(cacheKey, developers);
  return developers;
}

export function getAllMockDevelopers(): DeveloperProfile[] {
  return CITIES.flatMap((city) => getMockDevelopersForCity(city.id, 124));
}
