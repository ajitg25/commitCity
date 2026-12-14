/** Shared chat rules, used by both the API and the browser UI. */

export const GLOBAL_ROOM = "global";
export const MAX_MESSAGE_LENGTH = 500;
export const MESSAGES_PAGE_SIZE = 50;

/** Minimum gap between two messages from the same person. */
export const MIN_SECONDS_BETWEEN_MESSAGES = 3;
/** Burst limit: at most this many messages in the window below. */
export const MAX_MESSAGES_PER_WINDOW = 20;
export const RATE_WINDOW_MINUTES = 10;

/** GitHub accounts younger than this cannot post (blocks throwaway spam accounts). */
export const MIN_GITHUB_ACCOUNT_AGE_DAYS = 30;
/** Accounts younger than this cannot post links. */
export const MIN_ACCOUNT_AGE_FOR_LINKS_DAYS = 180;

const GITHUB_USERNAME = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;

export function towerRoom(username: string): string {
  return `tower:${username.trim().replace(/^@/, "").toLowerCase()}`;
}

/**
 * Direct-message room between two users.
 * The two usernames are sorted so dm:a:b and dm:b:a resolve to the same room.
 */
export function dmRoom(a: string, b: string): string {
  const [x, y] = [a, b]
    .map((u) => u.trim().replace(/^@/, "").toLowerCase())
    .sort();
  return `dm:${x}:${y}`;
}

/** Returns the other participant in a DM room, given the viewer's username. */
export function dmPartnerFromRoom(room: string, myUsername: string): string | null {
  if (!room.startsWith("dm:")) return null;
  const parts = room.slice(3).split(":");
  if (parts.length !== 2) return null;
  const me = myUsername.toLowerCase();
  if (parts[0] === me) return parts[1];
  if (parts[1] === me) return parts[0];
  return null;
}

/** Returns the two sorted participants for a valid dm: room, else null. */
export function parseDmRoom(
  room: string,
): { kind: "dm"; userA: string; userB: string } | null {
  if (!room.startsWith("dm:")) return null;
  const parts = room.slice(3).split(":");
  if (parts.length !== 2) return null;
  const [a, b] = parts;
  if (
    !GITHUB_USERNAME.test(a) ||
    !GITHUB_USERNAME.test(b) ||
    a !== a.toLowerCase() ||
    b !== b.toLowerCase() ||
    a === b
  )
    return null;
  return { kind: "dm", userA: a, userB: b };
}

/** Returns the tower owner's username for a tower room, or null for global/invalid. */
export function parseRoom(
  room: string,
): { kind: "global" } | { kind: "tower"; username: string } | { kind: "dm"; userA: string; userB: string } | null {
  if (room === GLOBAL_ROOM) return { kind: "global" };
  if (room.startsWith("dm:")) return parseDmRoom(room);
  if (!room.startsWith("tower:")) return null;
  const username = room.slice("tower:".length);
  if (!GITHUB_USERNAME.test(username) || username !== username.toLowerCase())
    return null;
  return { kind: "tower", username };
}

/** Trims, collapses runs of blank lines and strips control characters. */
export function cleanMessageBody(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LINK_PATTERN =
  /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|cn|ly|gg|co|me|app|dev|link|site|top)\b/i;

export function containsLink(body: string): boolean {
  return LINK_PATTERN.test(body);
}

export function accountAgeDays(
  createdAt: string | null | undefined,
  now = Date.now(),
): number | null {
  if (!createdAt) return null;
  const t = new Date(createdAt).getTime();
  if (!Number.isFinite(t)) return null;
  return (now - t) / 86_400_000;
}

export interface ChatMessage {
  id: number;
  room: string;
  author_github_id: number;
  author_username: string;
  author_avatar_url: string;
  body: string;
  created_at: string;
}

/**
 * Cookie that remembers which page to return to after GitHub login. Supabase only
 * accepts redirect URLs that exactly match its allow list, so the callback URL
 * itself carries no query string.
 */
export const LOGIN_RETURN_COOKIE = "gitropolis_login_next";

/** Only allow post-login redirects back to a path on this site. */
export function safeNextPath(raw: string | null): string {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\")
  )
    return "/";
  return raw;
}

/** Tower owner's username (lowercase) for a tower room, else null. */
export function towerOwnerFromRoom(room: string): string | null {
  const parsed = parseRoom(room);
  return parsed?.kind === "tower" ? parsed.username : null;
}

/** Short relative time like "just now", "5m ago", "3h ago", "2d ago". */
export function timeAgo(iso: string, now: number): string {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
