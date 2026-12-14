# Resident Avatars, Status Bubbles & Link Exchange

Shipped December 2026 on the `feature/resident-avatars` branch. Signed-in GitHub
users get their own street-level avatar in the 3D city. Signed-out visitors
stay translucent ghosts — exploring is still free, only having an avatar needs
sign-up. This follows the "ghost-to-visible" loop reverse-engineered from
`peopleofbengaluru.com` (see the brainstorming blueprint).

## What users can do
- **Become visible without login**: anyone clicking **Become visible** in `/world`
  opens the avatar picker (archetype + colours), lands on the street next to
  the plaza as their own avatar, and can roam immediately. Linking GitHub is an
  optional secondary action — the join happens later.
- **Own avatar**: pick one of six archetypes (Builder, Founder, Designer,
  Shipper, Reviewer, Architect) plus shirt / hair / skin colours in the picker
  or the fuller [`/avatar`](https://www.gitropolis.space/avatar) studio.
  Guests save their look on this device (`localStorage`); every GitHub id also
  gets a deterministic starter avatar.
- **Roam the city**: a fourth camera mode, **Walk** (`G` or the HUD button),
  drops the camera to pavement height behind your avatar — WASD/Arrows to roam,
  A/D or ←/→ to turn, Shift to jog, with a touch pad (forward/back/turn) on
  phones (`/world?mode=walk` deep-links it). Your avatar walks with a stride
  cycle; other visitors' roster avatars idle around their towers.
- **Hang out & chat**: clicking another resident's avatar opens the resident
  panel — say hi in City Chat, leave a note on their tower's guestbook, or open
  their GitHub.
- **Exchange links**: once GitHub is linked, residents can publish LinkedIn
  (`linkedin.com/in/…`), an X handle and a portfolio URL. They render in the
  resident panel with `rel="noopener noreferrer nofollow ugc"`.
- **Ephemeral status bubbles**: an emoji + short text that expires after
  1 h / 8 h / 24 h / 7 d, rendered above the avatar in 3D.

## Access model
- Reading the city, Wrapped, chat, picking an avatar and street roaming stay
  open to everyone — no login required.
- Linking GitHub (optional, same Supabase Auth flow as chat) makes the avatar
  portable across devices and unlocks status bubbles plus social-link exchange.
- Social links follow the chat rule: GitHub accounts must be older than
  6 months, which keeps throwaway spam accounts out of the link graph.
- Banned chat authors cannot have server-side avatars (`chat_authors.is_banned`).
- Until `004_resident_avatars.sql` is applied, the resident API degrades
  gracefully: the roster returns empty, viewers get starter defaults, and saving
  returns a clear "not set up yet" message while still saving locally.

## Data model
| Piece | Where |
| --- | --- |
| Migration | `supabase/migrations/004_resident_avatars.sql` |
| Table | `resident_profiles` (one row per signed-in GitHub user) |
| Columns | `archetype`, `shirt_color`, `hair_color`, `skin_color`, `status_emoji`, `status_text`, `status_expires_at`, `linkedin_url`, `x_handle`, `portfolio_url` |
| Identity | `github_user_id` FK to `chat_authors` (username + avatar come from there) |
| Access | Public `SELECT` (RLS) so browsers and realtime can render avatars; writes only through the server with the secret key |
| Live updates | `resident_profiles` joined to the `supabase_realtime` publication; the world page refetches on any change |

## Key files
| File | Role |
| --- | --- |
| `lib/residents/rules.ts` | Archetypes, palettes, status cleaning, link validation, deterministic spots & starter avatars |
| `lib/residents/store.ts` | Server reads/writes via the admin client, status expiry, author join |
| `app/api/residents/route.ts` | Public roster + signed-in viewer profile |
| `app/api/residents/me/route.ts` | Read / save the signed-in user's avatar, link-age enforcement |
| `game/entities/Residents.ts` | Instanced avatar rendering, name pills, status bubbles, ghost, pick cylinders |
| `game/systems/InteractionSystem.ts` | Avatar hover/click picking (nearer avatar beats the tower) |
| `lib/residents/local.ts` | Device-local avatar persistence (guests), safe parsing, profile mapping |
| `components/residents/AvatarPicker.tsx` | The "Become visible" picker shown in `/world` — no login required |
| `components/residents/ResidentPanel.tsx` | Clicked-avatar panel with link exchange actions |
| `components/residents/AvatarStudio.tsx`, `app/avatar/page.tsx` | Customization UI |
| `components/world/WorldExplorer.tsx` | Roster loading, realtime refresh, ghost "Become visible" banner |
| `tests/residentRules.test.ts` | Unit tests for validation, defaults and spot placement |

## Running it
1. Apply `supabase/migrations/004_resident_avatars.sql` in the Supabase SQL
   Editor (one-time per project).
2. No new env vars: avatar reads/writes use the existing Supabase keys and the
   GitHub-author refresh already used by chat.
3. Sign in with GitHub on `/world`, open `/avatar`, save — the avatar appears
   next to your tower and everyone's browser updates through realtime.

## Not built yet (next phases)
- **Live multiplayer positions**: broadcast resident positions on a Supabase
  Realtime channel so roaming visitors see each other move, instead of the
  deterministic idle spot and device-local viewer avatar.
- **Walk collision**: street roaming is currently bounds-clamped only; pavement
  vs. plaza-aware collision and road-crossing rules come next.
- **3D minimap and `F` find-people overlay** from the blueprint.
- Resident strip on the leaderboard and an SSR avatar directory page
  (`/residents`) for crawlers, mirroring the dual-layer SEO pattern.
