# CommitCity

> **Your year in code. Your place in the city.**

CommitCity is an interactive 3D developer city-building world powered by Three.js and Next.js. Every developer has a persistent plot inside a procedurally generated metropolis where their building's height and architectural tier reflect their 2026 public GitHub commits.

---

## Architecture Overview

CommitCity separates the **Three.js 3D game engine** (`game/`) from the **Next.js React UI & HUD** (`app/`, `components/`):

- **`game/core/`**: `Game.ts` (main loop & lifecycle), `SceneManager.ts`, `CameraManager.ts` (OrbitControls, smooth fly-to transitions, WASD/Arrow panning), `ResourceManager.ts` (GPU disposal), `SeededRandom.ts` (Mulberry32 + FNV-1a).
- **`game/generation/`**: Deterministic 10-step city builder (`CityGenerator.ts`, `DistrictGenerator.ts`, `RoadGenerator.ts`, `PlotGenerator.ts`, `BuildingGenerator.ts`, `TowerGenerator.ts`, `TreeGenerator.ts`).
- **`game/systems/`**: `PlotAllocationSystem.ts` (persistent plot assignment independent of commit rank), `InteractionSystem.ts` (instanced raycasting with drag vs click guard), `LightingSystem.ts` (day/sunset/night/auto cycle + night window & streetlight glow).
- **`game/rendering/`**: High-performance `InstancedMesh` batching (`TowerRenderer.ts`, `InstancedBuildings.ts`, `InstancedTrees.ts`, `Materials.ts` with procedural CanvasTexture window maps).
- **`game/entities/`**: Lightweight instanced `Vehicle.ts` and `Pedestrian.ts` simulation along city roads and blocks.
- **`lib/`**: Logarithmic height formula (`H = 20 + 12 * log10(commits + 1)`), 5-tier building classification, deterministic sample dataset, server-side GitHub REST/GraphQL lookup, memory cache, and rate limiting.
- **`supabase/migrations/`**: PostgreSQL + PostGIS schema for persistent developers, cities, districts, plots, towers, yearly stats, and sync jobs.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Configure server environment variables in `.env.local` for live GitHub GraphQL contribution verification and Supabase persistence:
   ```env
   GITHUB_TOKEN=ghp_your_server_token
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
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
- `npm test` — Run Vitest unit & engine tests
