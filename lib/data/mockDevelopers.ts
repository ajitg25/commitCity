import { getCityConfig } from "@/constants/cities";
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
 * Generates a realistic city skyline commit distribution:
 * - ~32% Tier 1 cottages (1 - 39 commits)
 * - ~28% Tier 2 studios (40 - 199 commits)
 * - ~22% Tier 3 high-rises (200 - 799 commits)
 * - ~12% Tier 4 landmarks (800 - 1,999 commits)
 * - ~6%  Tier 5 supertall monuments (2,000 - 6,500 commits)
 */
function sampleCommitCount(rng: SeededRandom, index: number): number {
  if (index === 0) return rng.int(4800, 6500);
  if (index === 1) return rng.int(3100, 4400);
  if (index === 2) return rng.int(2200, 2900);

  const roll = rng.next();
  if (roll < 0.32) return rng.int(1, 38);
  if (roll < 0.6) return rng.int(40, 199);
  if (roll < 0.82) return rng.int(200, 799);
  if (roll < 0.94) return rng.int(800, 1999);
  return rng.int(2000, 5200);
}

const developerCache = new Map<number, DeveloperProfile[]>();

export function getMockDevelopersForCity(
  _cityId = "global",
  count = 140
): DeveloperProfile[] {
  const cached = developerCache.get(count);
  if (cached) return cached;

  const world = getCityConfig("global");
  const rng = new SeededRandom(hashString(`mock-global-devs:${world.seed}`));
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
    const streakDays = Math.min(
      365,
      Math.max(1, Math.floor(Math.sqrt(publicCommits) * 1.6 + rng.int(1, 8)))
    );

    developers.push({
      id: `dev-glb-${String(i + 1).padStart(4, "0")}`,
      githubUserId: 10_000_000 + (hashString(username) % 89_000_000),
      username,
      displayName: displayName || username,
      avatarUrl: createAvatarDataUri(username),
      profileUrl: `https://github.com/${username}`,
      bio: rng.pick(BIOS),
      location: "Gitropolis Global",
      cityId: world.id,
      cityName: world.name,
      country: "Global",
      year: 2026,
      publicCommits,
      dataQuality: "mock",
      primaryLanguage,
      topRepo,
      streakDays,
      lastSyncedAt: "2026-12-01T00:00:00.000Z",
    });
  }

  developerCache.set(count, developers);
  return developers;
}

export function getAllMockDevelopers(): DeveloperProfile[] {
  return getMockDevelopersForCity("global", 140);
}
