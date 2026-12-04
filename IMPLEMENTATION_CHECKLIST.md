# CommitCity Implementation Checklist

## Phase 1: Foundation
- [x] Initialize Next.js App Router + TypeScript + Tailwind CSS
- [x] Configure modular directory structure (`app/`, `components/`, `game/`, `lib/`, `types/`, `constants/`, `config/`, `supabase/`, `tests/`)
- [x] Set up dark-navy HUD design system and navigation bar

## Phase 2: Procedural City Engine
- [x] Deterministic PRNG (`SeededRandom`)
- [x] Ground plane & city road grid (`RoadGenerator`)
- [x] Four district sectors (`downtown`, `innovation`, `residential`, `skyline`)
- [x] City blocks, parks, central public square & fountain (`PlotGenerator`)
- [x] 180+ generated plots per city (`gridSize = 8`, `2x2` plots per block minus parks)
- [x] Procedural trees & background filler buildings (`TreeGenerator`, `BuildingGenerator`)

## Phase 3: Tower Engine
- [x] Configurable logarithmic height formula `H = 20 + 12 * log10(commits + 1)`
- [x] Five architectural building tiers + deterministic style variants (`TowerGenerator`)
- [x] Persistent deterministic plot allocation independent of commit rank (`PlotAllocationSystem`)
- [x] Batched `InstancedMesh` rendering (`TowerRenderer`)
- [x] 124+ sample developer towers per city with varied commit counts
- [x] Hover tooltip & click-to-inspect developer panel

## Phase 4: Game Experience
- [x] Smooth `OrbitControls` with zoom, pan, keyboard WASD/Arrows, and fly-to transitions
- [x] Day / Dusk / Night / Auto-Cycle lighting with glowing windows and streetlights
- [x] Instanced vehicles and pedestrians moving through the city
- [x] Construction rise-in animation on city load

## Phase 5 & 6: Backend & GitHub Integration
- [x] PostgreSQL + PostGIS migration schema (`supabase/migrations/001_initial_schema.sql`)
- [x] Next.js API routes (`/api/cities`, `/api/world`, `/api/developers`, `/api/developers/[username]`, `/api/leaderboard`, `/api/github/search`)
- [x] Server-side GitHub public profile & 2026 commit collection with transparent `verified` / `estimated` / `mock` data quality tagging
- [x] Input validation (Zod), TTL caching, and rate limiting

## Phase 7: Pages & Verification
- [x] Home landing page with live 3D city preview (`/`)
- [x] Fullscreen World Explorer (`/world`)
- [x] Developer Profile page (`/developer/[username]`)
- [x] Global & City Leaderboard (`/leaderboard`)
- [x] Automated unit tests (`tests/towerCalculations.test.ts`, `tests/cityEngine.test.ts`)
