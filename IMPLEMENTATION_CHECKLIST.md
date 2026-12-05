# Gitropolis Implementation Checklist

## Phase 1: Foundation
- [x] Initialize Next.js App Router + TypeScript + Tailwind CSS
- [x] Configure modular directory structure (`app/`, `components/`, `game/`, `lib/`, `types/`, `constants/`, `config/`, `supabase/`, `tests/`)
- [x] Set up dark-navy HUD design system and navigation bar

## Phase 2 & 3: Global Procedural Ring Engine & Small-to-Big Towers
- [x] Deterministic PRNG (`SeededRandom`)
- [x] Origin-centered concentric ring grid (`RoadGenerator`, `PlotGenerator`, `CityGenerator`) that expands indefinitely without moving existing plots
- [x] Four district sectors (`downtown`, `innovation`, `residential`, `skyline`), parks, central civic plaza, and trees
- [x] Softened power-log height curve `H = 5 + 7.2 * (log10(commits + 1))^1.65` with 5 architectural tiers and compact-to-monument footprints
- [x] Batched `InstancedMesh` rendering (`TowerRenderer`, `InstancedBuildings`, `InstancedTrees`)

## Phase 4: Game Experience & Flight Modes
- [x] Multi-mode camera controller: Orbit, Free-Flight Drone (`F`), and Autopilot Skyline Tour (`T`)
- [x] Curved Fly-To transitions from search and leaderboard
- [x] Atmospheric sky dome, coastal ocean & hills, clouds, Day/Dusk/Night/Cycle lighting, vehicles with headlights, pedestrians, 3D landmark labels, and City Radar Minimap

## Phase 5 & 6: Database Persistence & GitHub Integration
- [x] PostgreSQL + PostGIS migration schema (`supabase/migrations/001_initial_schema.sql`)
- [x] Persistent SQL repository (`lib/db/sqliteStore.ts`, `lib/db/repository.ts`, `lib/db/supabaseMirror.ts`) storing `developers`, `plots`, `towers`, `yearly_stats`, and `sync_jobs`
- [x] Server-side GitHub GraphQL (`GITHUB_TOKEN`) + public contribution calendar + Commit Search integration
- [x] Input validation (Zod), caching, and rate limiting

## Phase 7: Pages & Verification
- [x] Unified Global World UI (`/`, `/world`, `/developer/[username]/2026`, `/leaderboard`)
- [x] Automated unit & persistence tests (`tests/`)

## Phase 8: Technical SEO & AI Discovery
- [x] Canonical `/developer/[username]/2026` profiles with real 404s and `noindex` for mock/0-commit profiles
- [x] Guide pages (`/github-wrapped-2026`, `/developer-wrapped-2026`, `/github-year-in-review`, `/how-it-works`, `/data-and-privacy`, `/stats`)
- [x] Full SSR HTML (no route-level `loading.tsx`), JSON-LD schemas, robots/sitemap/llms.txt rules
- [x] Conversion analytics events (GA4 / GTM / Vercel Analytics)
- [x] Production on custom domain `www.gitropolis.space`
- [ ] Search Console & Bing Webmaster verification + sitemap submission
