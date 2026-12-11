import type { User } from "@supabase/supabase-js";
import {
  MAX_MESSAGES_PER_WINDOW,
  MESSAGES_PAGE_SIZE,
  MIN_SECONDS_BETWEEN_MESSAGES,
  RATE_WINDOW_MINUTES,
  type ChatMessage,
} from "@/lib/chat/rules";
import { fetchGitHubUserById } from "@/lib/github/client";
import {
  getGitHubIdentityId,
  getSupabaseAdminClient,
} from "@/lib/supabase/auth";

const MESSAGE_COLUMNS =
  "id, room, author_github_id, author_username, author_avatar_url, body, created_at";
/** Re-check the GitHub profile (name, avatar, account age) at most once a day. */
const AUTHOR_REFRESH_MS = 24 * 60 * 60 * 1000;

export interface ChatAuthor {
  github_user_id: number;
  auth_user_id: string;
  github_username: string;
  avatar_url: string;
  github_created_at: string | null;
  is_banned: boolean;
  updated_at: string;
}

export class ChatStoreError extends Error {}

function db() {
  const client = getSupabaseAdminClient();
  if (!client)
    throw new ChatStoreError("Chat is not configured on this server.");
  return client;
}

/** Messages in a room, oldest first. `beforeId` loads the page before that message. */
export async function listMessages(
  room: string,
  beforeId?: number,
): Promise<ChatMessage[]> {
  let query = db()
    .from("chat_messages")
    .select(MESSAGE_COLUMNS)
    .eq("room", room)
    .order("id", { ascending: false })
    .limit(MESSAGES_PAGE_SIZE);
  if (beforeId) query = query.lt("id", beforeId);
  const { data, error } = await query;
  if (error) throw new ChatStoreError(error.message);
  return ((data ?? []) as ChatMessage[]).reverse();
}

/** Same as listMessages but never throws, for server-rendering pages. */
export async function listMessagesSafe(room: string): Promise<ChatMessage[]> {
  try {
    return await listMessages(room);
  } catch {
    return [];
  }
}

/**
 * Loads (and refreshes once a day) the chat author row for a signed-in GitHub user.
 * Username, avatar and account age come from GitHub's API by numeric id, not from the
 * browser, so they cannot be faked.
 */
export async function getOrRefreshAuthor(
  user: User,
): Promise<ChatAuthor | null> {
  const githubId = getGitHubIdentityId(user);
  if (!githubId) return null;

  const { data: existing, error } = await db()
    .from("chat_authors")
    .select("*")
    .eq("github_user_id", githubId)
    .maybeSingle<ChatAuthor>();
  if (error) throw new ChatStoreError(error.message);

  const fresh =
    existing &&
    Date.now() - new Date(existing.updated_at).getTime() < AUTHOR_REFRESH_MS;
  if (existing && fresh) return existing;

  const gh = await fetchGitHubUserById(githubId);
  const meta = user.user_metadata ?? {};
  const row = {
    github_user_id: githubId,
    auth_user_id: user.id,
    github_username:
      gh.data?.login ??
      existing?.github_username ??
      String(meta.user_name ?? ""),
    avatar_url:
      gh.data?.avatar_url ??
      existing?.avatar_url ??
      String(meta.avatar_url ?? ""),
    github_created_at:
      gh.data?.created_at ?? existing?.github_created_at ?? null,
    updated_at: new Date().toISOString(),
  };
  if (!row.github_username) return null;

  const { data: saved, error: saveError } = await db()
    .from("chat_authors")
    .upsert(row, { onConflict: "github_user_id" })
    .select("*")
    .single<ChatAuthor>();
  if (saveError) throw new ChatStoreError(saveError.message);
  return saved;
}

/** Returns a reason string when the author is posting too fast, otherwise null. */
export async function checkRateLimit(githubId: number): Promise<string | null> {
  const since = new Date(
    Date.now() - RATE_WINDOW_MINUTES * 60_000,
  ).toISOString();
  const { data, error } = await db()
    .from("chat_messages")
    .select("created_at")
    .eq("author_github_id", githubId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(MAX_MESSAGES_PER_WINDOW);
  if (error) throw new ChatStoreError(error.message);
  const rows = data ?? [];
  if (
    rows[0] &&
    Date.now() - new Date(rows[0].created_at).getTime() <
      MIN_SECONDS_BETWEEN_MESSAGES * 1000
  ) {
    return `Slow down a little: one message every ${MIN_SECONDS_BETWEEN_MESSAGES} seconds.`;
  }
  if (rows.length >= MAX_MESSAGES_PER_WINDOW) {
    return `You've sent a lot of messages. Take a short break and try again in a few minutes.`;
  }
  return null;
}

export async function insertMessage(
  author: ChatAuthor,
  room: string,
  body: string,
): Promise<ChatMessage> {
  const { data, error } = await db()
    .from("chat_messages")
    .insert({
      room,
      author_github_id: author.github_user_id,
      author_username: author.github_username,
      author_avatar_url: author.avatar_url,
      body,
    })
    .select(MESSAGE_COLUMNS)
    .single<ChatMessage>();
  if (error) throw new ChatStoreError(error.message);
  return data;
}

/** True when this author already has a message in the room (guestbooks allow one each). */
export async function hasPostedInRoom(
  githubId: number,
  room: string,
): Promise<boolean> {
  const { count, error } = await db()
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("author_github_id", githubId)
    .eq("room", room);
  if (error) throw new ChatStoreError(error.message);
  return (count ?? 0) > 0;
}

/** Newest guestbook notes across every tower, newest first. Never throws. */
export async function listLatestGuestbookNotes(
  limit = 12,
): Promise<ChatMessage[]> {
  try {
    const { data, error } = await db()
      .from("chat_messages")
      .select(MESSAGE_COLUMNS)
      .like("room", "tower:%")
      .order("id", { ascending: false })
      .limit(limit);
    if (error) throw new ChatStoreError(error.message);
    return (data ?? []) as ChatMessage[];
  } catch {
    return [];
  }
}

/** Number of guestbook notes per tower owner (lowercase username). Never throws. */
export async function getGuestbookNoteCounts(): Promise<
  Record<string, number>
> {
  try {
    const { data, error } = await db()
      .from("chat_messages")
      .select("room")
      .like("room", "tower:%")
      .limit(10000);
    if (error) throw new ChatStoreError(error.message);
    const counts: Record<string, number> = {};
    for (const { room } of (data ?? []) as Array<{ room: string }>) {
      const owner = room.slice("tower:".length);
      counts[owner] = (counts[owner] ?? 0) + 1;
    }
    return counts;
  } catch {
    return {};
  }
}
