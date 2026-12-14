# Gitropolis

> **Your year in code. Your place in the city.**

**Live:** [www.gitropolis.space](https://www.gitropolis.space) · Free GitHub Wrapped 2026, no login required · [City Chat](https://www.gitropolis.space/city-chat) for developers

Gitropolis is an interactive 3D developer metropolis powered by Next.js, TypeScript, Three.js, and Supabase. Every GitHub developer gets a persistent plot inside one shared, procedurally generated global 3D city where their building's height, architectural tier, and skyline presence reflect their **2026 public GitHub commits**.

---

## Core Product Idea & Principles

- **The 3D World Is the Product**: Gitropolis feels like an indie city-building game (inspired by Minecraft, SimCity, and stylized low-poly worlds) rather than a conventional analytics dashboard.
- **One Unified Global Metropolis**: Every searched GitHub developer is placed into one shared global city organized into four distinct districts (`Downtown Core`, `Innovation District`, `Residential Quarter`, `Skyline Promenade`).
- **Indefinite Outward Expansion**: The city grows concentrically outward in rings (`Ring 0`, `Ring 1`, `Ring 2`, ...) around `(0, 0)` as more developers join, without ever moving existing developers' plots.
- **Plot Persistence Independent of Commit Rank**: A developer's plot is permanently locked in the database; when their 2026 commits increase, their tower grows taller in-place on the exact same plot.
- **No Login Required to Explore**: Anyone can explore the 3D city, fly through the skyline, search any public GitHub username, inspect towers, read City Chat and guestbooks, and share their developer tower card on X.
- **Optional GitHub Sign-In to Talk**: Signing in with GitHub (Supabase Auth, no repository access) lets you post in **City Chat** and leave **one note per tower** in any developer's guestbook. A first sign-in builds your tower automatically. See [docs/city-chat.md](docs/city-chat.md).
- **Resident Avatars Open to Everyone**: any visitor can click **Become visible**, pick an archetype and colours, land on the street next to the plaza as their own avatar, and roam the city in the new **Walk** camera mode (`G`, `?mode=walk`, touch pad on phones) — no login required, with the look saved on-device; optionally linking GitHub later makes the avatar portable and unlocks status bubbles plus LinkedIn/X/portfolio link exchange through `/api/residents`. Signed-out visitors who haven't picked yet explore as a translucent ghost. See [docs/avatars.md](docs/avatars.md).
- **Transparent GitHub Data**: Strictly separates `verified` public commit totals (server-side GraphQL) from `estimated` (unauthenticated public fallback) and `mock` (test fixtures only; the live city holds only searched GitHub users), and excludes private repository commit counts from tower heights.

---

## Technical Stack

- **Frontend & Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **3D Game Engine**: Three.js (imperative engine decoupled from React UI via `InstancedMesh`, `OrbitControls`, custom GLSL sky shader, procedural `CanvasTexture` window facades, and `ResourceManager` GPU cleanup)
- **Backend & Persistence**: Next.js Route Handlers, Zod validation, Supabase PostgreSQL (`developers`, `plots`, `towers`, `chat_authors`, `chat_messages` with Row Level Security), and local SQLite (`node:sqlite`) fallback for zero-config offline/test execution
- **Auth & Realtime**: Supabase Auth (GitHub provider) via `@supabase/ssr`, Supabase Realtime for live chat messages and the "N online" presence count
- **GitHub Integration**: Server-side GitHub GraphQL (`contributionsCollection`) + public contribution calendar & Commit Search fallbacks
- **Social Sharing & OG**: Dynamic `1200×630` PNG cards via `next/og` (`ImageResponse`) + X (`twitter:card = summary_large_image`) metadata + clipboard image copy & mobile Web Share
- **Testing**: Vitest

---

## Tower Height & Architectural Tiers

### Height Formula
Virtual height (`virtualHeight` in meters) is computed in [towerHeight.ts](lib/calculations/towerHeight.ts) using a softened power-log curve so low-commit contributors appear as cozy 1–3 story workshops while high-commit contributors soar as skyscrapers:

$$H = 5 + 7.2 \times \left(\log_{10}(\text{commits} + 1)\right)^{1.65}$$

Scene world height uses `sceneScale = 0.92`.

| Tier | Name | 2026 Public Commits | Visual Architecture |
| :--- | :--- | :--- | :--- |
| **1** | Starter Cottage | `0 – 39` | Compact footprint (`~0.62×`), low podium, cozy 1–3 story block |
| **2** | Modern Studio | `40 – 199` | Mid-rise block with stepped upper terrace |
| **3** | Tech Skyscraper | `200 – 799` | Chamfered octagonal glass or stepped tower + rooftop spire |
| **4** | Elite Landmark | `800 – 1,999` | High-rise landmark with illuminated halo ring & spire |
| **5** | Skyline Monument | `2,000+` | Supertall spire with glowing crown, halo band & landmark label |

---

## Procedural City & Outward Ring Architecture

- **Deterministic Generation** ([SeededRandom.ts](game/core/SeededRandom.ts)): Mulberry32 PRNG + FNV-1a string hashing ensures identical seeds and usernames always yield identical city layouts, colors, and tower variants.
- **Concentric Ring Grid** ([RoadGenerator.ts](game/generation/RoadGenerator.ts), [PlotGenerator.ts](game/generation/PlotGenerator.ts), [CityGenerator.ts](game/generation/CityGenerator.ts)):
  - Blocks sit on fixed origin-centered `(bx, bz)` coordinates (`(bx + 0.5) * cellPitch`).
  - `Ring 0` forms the central `4×4` blocks around the civic plaza fountain; `Ring 1`, `Ring 2`, `Ring 3`, ... expand outward as needed (`plots.length >= developers.length + 12`).
  - Plot IDs follow `GLB-R<ring>-<DISTRICT>-<number>` (e.g. `GLB-R02-INNOVATION-000048`).
- **3D Rendering & Simulation** (`game/`):
  - **Batched Instancing**: Roads, lane stripes, zebra crosswalks, streetlights, trees, filler buildings, vehicles (with headlights), pedestrians, and multi-layer towers are rendered via `InstancedMesh`.
  - **Environment** ([Environment.ts](game/world/Environment.ts)): Gradient sky dome shader, night starfield, surrounding ocean bay, coastal seawall, low-poly horizon hills, and drifting voxel clouds.
  - **Lighting** ([LightingSystem.ts](game/systems/LightingSystem.ts)): `Day`, `Dusk`, `Night`, and `Auto Cycle` modes adjusting sun arc, sky colors, fog, streetlights, vehicle headlights, and window emissive glow.
  - **Camera Modes** ([CameraManager.ts](game/core/CameraManager.ts)):
    - **Orbit**: Damped `OrbitControls`, `WASD`/Arrow panning, zoom, and curved parabolic fly-to transitions.
    - **Fly (`F`)**: Free-flight drone camera (`Drag` to steer, `WASD` to fly, `Space`/`Shift` to ascend/descend, scroll wheel speed `16–160 m/s`, plus mobile touch thrusters).
    - **Tour (`T`)**: Closed `CatmullRomCurve3` autopilot skyline tour.

---

## Database Schema (PostgreSQL / Supabase & SQLite)

Defined in [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) with Row Level Security enabled (public read-only `SELECT`, server-only writes via `SUPABASE_SECRET_KEY`):

1. **`developers`** — Public GitHub identity & 2026 commit stats (`id`, `github_user_id`, `github_username`, `display_name`, `avatar_url`, `profile_url`, `bio`, `primary_language`, `top_repo`, `public_commits`, `streak_days`, `data_quality`, `data_note`, `calendar`, `last_synced_at`, timestamps).
2. **`plots`** — Persistent virtual land slots (`id`, `ring`, `district_type`, `plot_number`, `position_x`, `position_z`, `is_occupied`).
3. **`towers`** — Assigned 2026 tower per developer & plot (`id`, `developer_id`, `plot_id`, `virtual_height`, `scene_height`, `building_tier`, `appearance_seed`, timestamps).
4. **`chat_authors`** — One row per GitHub user who signed in to chat ([002_chat_guestbook.sql](supabase/migrations/002_chat_guestbook.sql)): GitHub id, auth user id, username, avatar, GitHub account creation date, `is_banned`. Server-only (no RLS policies).
5. **`resident_profiles`** — One avatar row per signed-in resident ([004_resident_avatars.sql](supabase/migrations/004_resident_avatars.sql)): `archetype`, `shirt_color`, `hair_color`, `skin_color`, ephemeral `status_emoji`/`status_text`/`status_expires_at`, and exchangeable `linkedin_url`/`x_handle`/`portfolio_url`, keyed by GitHub id. Public read, server-only writes, realtime-published.
5. **`chat_messages`** — City Chat (`room = 'global'`) and tower guestbook notes (`room = 'tower:<lowercase username>'`). Public read, server-only writes, in the `supabase_realtime` publication. [003_guestbook_one_note.sql](supabase/migrations/003_guestbook_one_note.sql) adds a unique index so each author can leave one note per tower.

[repository.ts](lib/db/repository.ts) uses Supabase PostgreSQL ([supabaseStore.ts](lib/db/supabaseStore.ts)) as the primary read/write database when configured, and falls back to local SQLite ([sqliteStore.ts](lib/db/sqliteStore.ts)) for local/offline tests.

---

## Pages & API Endpoints

### Pages
- `/` — Landing experience with live interactive 3D world background, search, FAQ, and global stats
- `/github-wrapped-2026` — Dedicated free 2026 GitHub Wrapped generator & guide
- `/developer-wrapped-2026` — Architectural tiers, city districts, and builder comparison guide
- `/github-year-in-review` — 2026 coding recap, streak, and heatmap overview
- `/how-it-works` — Tower height formula, GraphQL data pipeline, and ring generation
- `/data-and-privacy` — Public-only data, private repo exclusion, what optional GitHub sign-in stores, and indexability rules
- `/city-chat` — Indexable guide to City Chat & tower guestbooks, with the latest guestbook notes and FAQ
- `/avatar` — Resident avatar studio for signed-in GitHub users (archetype, colours, status bubble, LinkedIn/X/portfolio links)
- `/chat` — Short share link: 307 redirect to `/world?chat=1` (opens the 3D world with City Chat open)
- `/auth/callback` — GitHub sign-in callback (Supabase code exchange; builds a tower for first-time users)
- `/stats` — Live aggregate city statistics (towers, commits, languages, districts)
- `/world` — Fullscreen 3D World Explorer (`?focus=<username>`, `?mode=fly|tour`, `?chat=1` opens City Chat), district jumps, slide-over Tower Inspector; hovering a tower shows "Leave a note for @user", clicking it opens that tower's guestbook book
- `/developer/[username]/2026` — Canonical developer profile: guestbook at the top, 2026 public commit breakdown, persistent plot code, activity heatmap, and `1200×630` share card preview (`/developer/[username]` permanently redirects here)
- `/leaderboard` — Global ranking, 25 per page (`?page=N`), search by name/@username (`?q=`, noindex), "Latest arrivals" strip, "Latest guestbook notes" strip, 📖 note counts and direct `Fly` links
- `/llms.txt`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` — Search & AI crawler metadata endpoints

### API Routes
- `GET /api/world` — Generated world payload from persisted developers
- `GET /api/cities` — Global world configuration and stats
- `GET /api/developers` — Persisted developer roster
- `GET /api/developers/[username]` — Lookup/sync developer + assigned tower (`?refresh=1` supported)
- `GET /api/github/search?username=...` — Rate-limited GitHub lookup + persistent plot/tower assignment
- `GET /api/leaderboard` — Ranked towers by 2026 commits
- `GET /api/og/[username]` — Dynamic `1200×630` PNG tower share card (`?download=1` for attachment download)
- `GET /api/chat?room=global|tower:<user>&before=<id>` — Public message list (oldest first) plus the signed-in `viewer`
- `POST /api/chat` `{ room, body }` — Post a message (GitHub sign-in, account age, link and rate limits, one note per tower)
- `GET /api/chat/counts` — Guestbook note count per tower owner
- `GET /api/residents` — Public resident avatar roster for the 3D city plus the signed-in viewer's avatar
- `GET/PUT /api/residents/me` — Read or save the signed-in user's avatar (archetype, colours, status bubble, social links)

---

## SEO & AI Discovery

- **Canonical domain**: `https://www.gitropolis.space` (`lib/seo/site.ts`); the apex domain redirects to `www`.
- **Profile indexability** (`lib/seo/profile.ts`): unknown usernames return a real HTTP 404; mock fixtures and 0-commit profiles render with `noindex, follow`; only verified, non-zero profiles appear in `sitemap.xml` and `llms.txt`.
- **Crawlable SSR**: no route-level `loading.tsx` boundaries, so crawlers receive full visible HTML without JavaScript. `/world` with query params is `noindex, follow`.
- **Structured data** (`components/seo/JsonLd.tsx`): `WebSite` (with `SearchAction`), `Organization`, `SoftwareApplication` (featureList includes City Chat and guestbooks), `FAQPage`, `HowTo`, `ProfilePage` (with a `CommentAction` count of guestbook notes), and `BreadcrumbList`.
- **Sitemap**: static pages incl. `/city-chat`, leaderboard `?page=2..N`, and every non-zero developer profile; dates come from `STATIC_LAST_MODIFIED` in `lib/seo/site.ts` (bump it when page content changes).
- **robots.txt**: allows all public pages, `/api/og/` share images, and `/llms.txt` for search and AI crawlers (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, ClaudeBot, …); blocks internal JSON APIs, `/api/chat`, `/auth/` and `/chat`.
- **Wording rule**: getting your Wrapped needs no login; GitHub sign-in is optional and only for posting. Keep copy consistent with that.
- **Analytics** (`lib/analytics/events.ts`): Vercel Analytics and GA4 (gtag.js) with `developer_username_search`, `developer_tower_viewed`, `share_tower_clicked`, and `explore_3d_world_click` events.

---

## Project Structure

```text
gitropolis/
├── app/                   # Next.js App Router pages, OG/icon routes & API handlers
├── components/            # React UI, HUD, search, share actions & dynamic 3D canvas wrapper
├── config/                # Game & camera constants
├── constants/             # Global city & district specifications
├── game/                  # Decoupled Three.js engine (core, world, generation, rendering, systems, entities)
├── lib/                   # Height/tier formulas, GitHub integration, SQLite/Supabase DB, cache, OG renderer
├── supabase/migrations/   # PostgreSQL schema & RLS policies (001 core, 002 chat, 003 one note per tower)
├── videos/                # Launch/announcement videos; videos/tools/tara-voice.sh = approved free narration voice
├── tests/                 # Vitest unit & persistence test suites
└── types/                 # Shared TypeScript interfaces
```

---

## Local Setup & Environment Variables

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` (see [.env.example](.env.example)):
   ```env
   GITHUB_TOKEN=your_github_token
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
   SUPABASE_SECRET_KEY=your_secret_key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   # GitHub sign-in itself is configured in Supabase (Auth > Providers > GitHub), not here.
   # Optional: Search Console / Bing Webmaster verification tokens
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
   NEXT_PUBLIC_BING_SITE_VERIFICATION=
   ```
3. Apply the migrations in [supabase/migrations](supabase/migrations) in order (001, 002, 003) in your Supabase SQL Editor.
4. For GitHub sign-in (chat & guestbooks), follow the setup in [docs/city-chat.md](docs/city-chat.md#setup): GitHub OAuth App, Supabase GitHub provider, and redirect URLs (including `http://localhost:3000/auth/callback`).
5. Start the development server:
   ```bash
   npm run dev
   ```
6. Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/world](http://localhost:3000/world).

---

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Production build (`next build`)
- `npm run start` — Start production server
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run Vitest test suite (`vitest run`)
