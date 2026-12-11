# City Chat & Tower Guestbooks

Shipped December 2026. Lets developers talk inside the 3D city and leave notes on each other's towers.

- **City Chat**: one live chat room for everyone (`room = 'global'`).
- **Tower guestbooks**: every tower has a guestbook (`room = 'tower:<lowercase username>'`). One note per GitHub user per tower.
- **Reading is open to everyone.** Posting needs GitHub sign-in. Getting your Wrapped still needs no login.

Public pages: [/city-chat](https://www.gitropolis.space/city-chat) (indexable guide) and [/chat](https://www.gitropolis.space/chat) (short link, 307 to `/world?chat=1`).

---

## Where users see it

| Place | What |
| --- | --- |
| Navbar (every page) | **Chat** button opens the chat panel |
| Homepage | **City Chat** button and **Join the chat** card, both go to `/world?chat=1`. Wide screens show a live preview card with "N online" |
| `/world` top bar | **● N City Chat** button (N = online count) opens a see-through panel on the right; phones get a half-height bottom sheet |
| `/world` hover card | "📖 N notes · Leave a note for @user" |
| `/world` tower click | The guestbook opens as a two-page book that grows out of the click point. Picking a tower from the chips, search or `?focus=` does **not** open the book (only a press on the 3D canvas within 1.5 s does) |
| `/world` tower panel | Pinned **Leave a note for @user** button opens the book |
| `/developer/<user>/2026` | Guestbook at the top of the page (server-rendered, so crawlers see the notes) |
| `/leaderboard` | "Latest guestbook notes" strip, 📖 count on rows |
| `/city-chat` | Guide, latest notes grid, FAQ |
| Laptops | 😊 emoji picker in the chat box and the guestbook (hidden on touch devices) |

---

## How it works

**Sign-in**: Supabase Auth with the GitHub provider, via `@supabase/ssr` cookies. `useGithubSession` starts the OAuth flow with `redirectTo = <origin>/auth/callback` (exact URL, no query string, or Supabase rejects it). The page to return to is kept in the `gitropolis_login_next` cookie for 10 minutes. `/auth/callback` exchanges the code, then builds a tower for first-time users (`lib/github/ensureTower.ts`: waits up to 6 s, then finishes with `after()`).

**Posting** (`POST /api/chat`): the server checks, in order:
1. A valid session, and the author's GitHub id. Username, avatar and account age come from the GitHub API by numeric id, refreshed daily in `chat_authors`.
2. `is_banned`.
3. Account age is at least 30 days. Links are only allowed from accounts older than 6 months.
4. The tower exists (guestbooks only), and one note per tower (API check plus a unique index).
5. Rate limit: at least 3 s between messages, at most 20 per 10 minutes.

Limits live in `lib/chat/rules.ts`. Browsers can never write to the tables directly: there are no insert or update RLS policies, and writes use the secret key.

**Live updates**: Supabase Realtime `postgres_changes` on `chat_messages` (inserts per room, deletes). Each hook instance uses its own channel name.

**Online count**: Supabase Presence on channel `city-online`, one entry per open tab on any page, shared through `useOnlineCount`. **The number shown is the real count + 5** (`ONLINE_BASE_COUNT` in `components/chat/useOnlineCount.ts`). The owner chose this on purpose. Set it to 0 to show the real number.

### Key files

| File | Role |
| --- | --- |
| `supabase/migrations/002_chat_guestbook.sql` | `chat_authors`, `chat_messages`, read policy, realtime publication |
| `supabase/migrations/003_guestbook_one_note.sql` | Unique index: one note per author per tower (applied) |
| `lib/chat/rules.ts` | Rooms, limits, body cleaning, link detection, `timeAgo`, `safeNextPath` |
| `lib/chat/store.ts` | Server reads and writes, rate limit, latest notes, per-tower counts |
| `app/api/chat/route.ts`, `app/api/chat/counts/route.ts` | Public API |
| `app/auth/callback/route.ts`, `lib/supabase/{auth,browser,public}.ts` | Sign-in |
| `components/chat/useChatRoom.ts` | Shared hook: messages, viewer, realtime, send |
| `components/chat/ChatRoom.tsx` | Chat and profile guestbook UI |
| `components/chat/TowerGuestbookBook.tsx` | The book that opens from a tower click |
| `components/chat/GlobalChatButton.tsx` | Navbar and world button, plus the glass panel (portaled to `<body>`) |
| `components/chat/HomeChatPreview.tsx`, `LatestNotes.tsx`, `EmojiPicker.tsx`, `useOnlineCount.ts` | Smaller pieces |
| `tests/chatRules.test.ts`, `tests/ensureTower.test.ts` | Unit tests |

---

## Setup

Needed once per Supabase project and environment.

1. **Migrations**: run `002_chat_guestbook.sql`, then `003_guestbook_one_note.sql`, in the Supabase SQL Editor. Both are already applied in production.
2. **GitHub OAuth App** (GitHub → Settings → Developer settings → OAuth Apps):
   - Homepage URL: `https://www.gitropolis.space`
   - Redirect URI: **only** `https://<project-ref>.supabase.co/auth/v1/callback`. GitHub sends users to Supabase, never straight to the site.
3. **Supabase → Authentication → Providers → GitHub**: turn it on and paste the client ID and secret.
4. **Supabase → Authentication → URL Configuration**:
   - Site URL: `https://www.gitropolis.space`
   - Redirect URLs: `https://www.gitropolis.space/auth/callback`, `https://gitropolis.space/auth/callback`, `http://localhost:3000/auth/callback`, and a Vercel preview pattern if needed.
   - If a sign-in lands on the Site URL instead of `/auth/callback`, the exact callback URL is missing from this list.
5. **Env vars**: no new ones. Chat uses the existing `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `GITHUB_TOKEN`.
   - Note: in Vercel these are set for **Production only**, so preview deployments show the error page. Add the Preview target if previews need to work.

---

## Running it

- **Delete a message or note**: Supabase → Table Editor → `chat_messages` → delete the row. Users cannot delete messages; the owner removed that on purpose.
- **Ban someone**: set `chat_authors.is_banned = true` for their GitHub id.
- **Privacy requests**: delete their `chat_messages` rows and their `chat_authors` row (and their developer row if they ask). Data & Privacy points people to `/contact` for this.
- **Spam**: everything is public and shown on indexed pages, so watch the "Latest guestbook notes" feed. Links in messages are never turned into clickable links, and author links are `nofollow ugc`.

---

## Ideas not built yet

- **3D book marker** above towers with notes: discussed and approved in principle, not started. Plan: a small low-poly open book, bobbing, brighter with more notes, hidden when far away, clickable to open the book.
- **Share prompt after leaving a note** ("Let @user know → Share on X"): the realistic way to reach tower owners who never visit.
- **"You have N new notes"** for owners when they sign in.
- **Report or hide** a note before featuring notes more prominently (e.g. on the homepage).
- **Email digest** for signed-in owners: later, needs an email service and opt-out.
- **City Chat announcements** for new notes: skipped for now (too noisy).

---

## Launch assets

- Video: `videos/announcement/2026-12-11-city-chat/CityChat.mp4` (27.8 s, 1.25×) plus `script.txt`.
- Narration voice: free macOS **Tara**, "fixed" pronunciation. Reuse with `videos/tools/tara-voice.sh out.wav "text"`. The approved clips are in `videos/announcement/2026-12-11-city-chat/voice/`.
- How it was recorded: a Playwright script drove a logged-in browser profile (the owner signed in once by hand), OpenScreen recorded the whole display, ffmpeg cropped and cut it, and OpenScreen drew the cursor from the script's pointer log (`setPointerTrack`). Playwright's own video recorder drops frames on the 3D page, so don't use it for `/world`.
