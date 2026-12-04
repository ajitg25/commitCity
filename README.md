# CommitCity

> **Your year in code. Your place in the city.**

CommitCity is a unified, expanding global 3D developer metropolis powered by Three.js and Next.js. Every developer claims a persistent plot in one shared procedural world where their building's height and architectural tier scale with their 2026 public GitHub commits.

---

## Architecture Overview

- **Unified Global World & Outward Ring Expansion (`game/generation/`)**:
  - Organizes city blocks around `(0, 0)` in concentric rings (`Ring 0`, `Ring 1`, `Ring 2`, ...) via [RoadGenerator.ts](file:///Users/ajit/Documents/Github/commitCity/game/generation/RoadGenerator.ts) and [CityGenerator.ts](file:///Users/ajit/Documents/Github/commitCity/game/generation/CityGenerator.ts).
  - As more developers join, new perimeter rings generate automatically while inner-ring plots remain invariant.
- **Small-to-Big Commit Skyline (`lib/calculations/`)**:
  - Uses `H = 6 + 18 * log10(commits + 1)` so low-commit contributors appear as cozy 1–3 story workshops alongside towering Tier 5 supertall monuments.
- **Database Persistence (`lib/db/`)**:
  - Persists `developers`, `plots`, `towers`, `yearly_stats`, and `sync_jobs` in local SQLite (`node:sqlite` at `.data/commitcity.db`) out of the box, with automatic Supabase PostgreSQL mirroring when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured.
- **3D Engine & Flight Modes (`game/core/`, `game/rendering/`, `game/world/`)**:
  - InstancedMesh rendering, gradient sky dome, surrounding coastal bay, drifting clouds, vehicles with headlights, pedestrians, Day/Dusk/Night/Cycle lighting, and **Orbit**, **Free-Flight Drone (`F`)**, and **Autopilot Skyline Tour (`T`)** camera modes.
- **Server-Side GitHub Integration (`lib/github/`)**:
  - Uses `GITHUB_TOKEN` (GraphQL `contributionsCollection`) for `verified` 2026 public commit counts, with public contribution calendar and Commit Search fallbacks when unauthenticated.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Add `.env` (gitignored) with your server-side GitHub token:
   ```env
   GITHUB_TOKEN=your_github_token
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/world](http://localhost:3000/world).

---

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Production build
- `npm run typecheck` — Run TypeScript compiler check
- `npm test` — Run Vitest unit & persistence tests
