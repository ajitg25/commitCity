# Resident Avatars, Status Bubbles & Link Exchange

Shipped December 2026 on the `feature/resident-avatars` branch. Signed-in GitHub
users get their own street-level avatar in the 3D city. Signed-out visitors
stay translucent ghosts — exploring is still free, only having an avatar needs
sign-up. This follows the "ghost-to-visible" loop reverse-engineered from
`peopleofbengaluru.com` (see the brainstorming blueprint).

## What users can do
- **Own avatar**: pick one of six archetypes (Builder, Founder, Designer,
  Shipper, Reviewer, Architect) plus shirt / hair / skin colours on
  [`/avatar`](https://www.gitropolis.space/avatar). Every GitHub id also gets a
  deterministic starter avatar, so even users who never customise look
  consistent.
- **Hang out in the city**: each avatar idles on a deterministic sidewalk spot
  around its owner's tower (plaza fallback before the tower is built), with a
  name pill and a viewer highlight ring. Avatars render with the same instanced
  low-poly person parts as the pedestrian crowd, so the scene stays cheap.
- **Chat & interact**: clicking an avatar opens the resident panel — say hi in
  City Chat, leave a note on their tower's guestbook, or open their GitHub.
- **Exchange links**: residents can publish LinkedIn (`linkedin.com/in/…`),
  an X handle and a portfolio URL. They render in the resident panel with
  `rel="noopener noreferrer nofollow ugc"`.
- **Ephemeral status bubbles**: an emoji + short text that expires after
  1 h / 8 h / 24 h / 7 d, rendered above the avatar in 3D.

## Sign-up gating (by design)
- Reading the city, Wrapped and chat stays open to everyone.
- Avatars, status bubbles and link exchange require GitHub sign-in
  (the same Supabase Auth flow used by chat).
- Social links follow the chat rule: GitHub accounts must be older than
  6 months, which keeps throwaway spam accounts out of the link graph.
- Banned chat authors cannot have avatars (`chat_authors.is_banned`).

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
- **Walk mode for your own avatar** (WASD street-level camera): the ground work
  exists (avatar entity, spots, ghost), a controlled character needs collision
  against the road/plot grid.
- **Live multiplayer positions**: broadcast resident positions on a Supabase
  Realtime channel instead of the deterministic idle spot.
- **3D minimap and `F` find-people overlay** from the blueprint.
- Resident strip on the leaderboard and an SSR avatar directory page
  (`/residents`) for crawlers, mirroring the dual-layer SEO pattern.
