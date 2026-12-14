import type { User } from "@supabase/supabase-js";
import {
  MAX_RESIDENTS_RENDERED,
  STATUS_MAX_CHARS,
  defaultAvatarForUser,
  xUrlFromHandle,
  type ResidentPatch,
} from "@/lib/residents/rules";
import { getGitHubIdentityId, getSupabaseAdminClient } from "@/lib/supabase/auth";
import type { ResidentAvatar, ResidentProfile } from "@/types/resident";

export class ResidentStoreError extends Error {}

/** Columns shared by every read; joins chat_authors for username and avatar. */
const PROFILE_SELECT =
  "github_user_id, archetype, shirt_color, hair_color, skin_color, status_emoji, status_text, status_expires_at, linkedin_url, x_handle, portfolio_url, updated_at";

interface ResidentRow {
  github_user_id: number;
  archetype: string;
  shirt_color: string;
  hair_color: string;
  skin_color: string;
  status_emoji: string | null;
  status_text: string | null;
  status_expires_at: string | null;
  linkedin_url: string | null;
  x_handle: string | null;
  portfolio_url: string | null;
  updated_at: string;
}

interface AuthorRow {
  github_username: string;
  avatar_url: string;
  is_banned: boolean;
}

interface ResidentRowWithAuthor extends ResidentRow {
  chat_authors: AuthorRow | null;
}

function db() {
  const client = getSupabaseAdminClient();
  if (!client) {
    throw new ResidentStoreError("Avatars are not configured on this server.");
  }
  return client;
}

/**
 * True when Supabase reports the resident table as missing — the 004 migration
 * has not been applied to this project yet. Avatar reads then fall back to
 * starter defaults instead of failing the request.
 */
export function isMissingResidentTable(err: unknown): boolean {
  const message =
    err instanceof Error || typeof err === "string"
      ? String(err instanceof Error ? err.message : err)
      : "";
  return (
    message.includes("Could not find the table") ||
    message.includes("schema cache") ||
    message.includes("does not exist") ||
    message.includes("PGRST205")
  );
}

/** Friendly copy for the one case where saving genuinely cannot work yet. */
export const AVATARS_NOT_SET_UP_MESSAGE =
  "Avatar saving isn't set up on this server yet (run supabase/migrations/004_resident_avatars.sql). Your look is saved on this device meanwhile.";

function statusIsLive(expiresAt: string | null, nowMs: number): boolean {
  if (!expiresAt) return true;
  return new Date(expiresAt).getTime() > nowMs;
}

function toAvatar(
  row: ResidentRowWithAuthor,
  author: AuthorRow,
  nowMs: number,
): ResidentAvatar {
  const live = statusIsLive(row.status_expires_at, nowMs);
  return {
    githubId: row.github_user_id,
    username: author.github_username,
    avatarUrl: author.avatar_url,
    archetype: row.archetype as ResidentAvatar["archetype"],
    shirtColor: row.shirt_color,
    hairColor: row.hair_color,
    skinColor: row.skin_color,
    statusEmoji: live ? row.status_emoji : null,
    statusText: live ? row.status_text : null,
    linkedinUrl: row.linkedin_url,
    xUrl: xUrlFromHandle(row.x_handle),
    portfolioUrl: row.portfolio_url,
  };
}

function toProfile(
  row: ResidentRow,
  author: AuthorRow,
  nowMs: number,
): ResidentProfile {
  return {
    ...toAvatar({ ...row, chat_authors: author } as ResidentRowWithAuthor, author, nowMs),
    statusExpiresAt: statusIsLive(row.status_expires_at, nowMs)
      ? row.status_expires_at
      : null,
  };
}

/**
 * Every resident whose avatar should be in the city right now, newest activity
 * first, capped so the WebGL scene stays cheap. Never throws.
 */
export async function listResidentAvatars(): Promise<ResidentAvatar[]> {
  try {
    const { data, error } = await db()
      .from("resident_profiles")
      .select(`${PROFILE_SELECT}, chat_authors(github_username, avatar_url, is_banned)`)
      .order("updated_at", { ascending: false })
      .limit(MAX_RESIDENTS_RENDERED * 2);
    if (error) throw new ResidentStoreError(error.message);
    const now = Date.now();
    return ((data ?? []) as unknown as ResidentRowWithAuthor[])
      .filter((row) => row.chat_authors && !row.chat_authors.is_banned)
      .slice(0, MAX_RESIDENTS_RENDERED)
      .map((row) => toAvatar(row, row.chat_authors!, now));
  } catch (err) {
    if (err instanceof ResidentStoreError) {
      console.error("[Gitropolis][residents]", err.message);
    }
    return [];
  }
}

export async function getResidentProfile(
  githubId: number,
  author: AuthorRow,
): Promise<ResidentProfile> {
  let data: ResidentRow | null = null;
  try {
    const { data: row, error } = await db()
      .from("resident_profiles")
      .select(PROFILE_SELECT)
      .eq("github_user_id", githubId)
      .maybeSingle<ResidentRow>();
    if (error) {
      if (!isMissingResidentTable(error.message)) {
        throw new ResidentStoreError(error.message);
      }
    } else {
      data = row;
    }
  } catch (err) {
    if (!isMissingResidentTable(err)) throw err;
    data = null;
  }
  if (data) return toProfile(data, author, Date.now());

  // First visit: deterministic starter avatar derived from the GitHub id.
  const fallback = defaultAvatarForUser(githubId, author.github_username);
  return {
    githubId,
    username: author.github_username,
    avatarUrl: author.avatar_url,
    statusExpiresAt: null,
    ...fallback,
  };
}

/**
 * Saves an avatar update for the signed-in GitHub user. Missing fields keep their
 * stored values, empty strings clear links, and status updates set a fresh expiry.
 */
export async function saveResidentProfile(
  githubId: number,
  author: AuthorRow,
  patch: ResidentPatch,
): Promise<ResidentProfile> {
  let existing: ResidentRow | null = null;
  try {
    const { data: row, error: readError } = await db()
      .from("resident_profiles")
      .select(PROFILE_SELECT)
      .eq("github_user_id", githubId)
      .maybeSingle<ResidentRow>();
    if (readError) {
      if (!isMissingResidentTable(readError.message)) {
        throw new ResidentStoreError(readError.message);
      }
    } else {
      existing = row;
    }
  } catch (err) {
    if (!isMissingResidentTable(err)) throw err;
    existing = null;
  }

  const defaults = defaultAvatarForUser(githubId, author.github_username);
  const current: ResidentRow = existing ?? {
    github_user_id: githubId,
    archetype: defaults.archetype,
    shirt_color: defaults.shirtColor,
    hair_color: defaults.hairColor,
    skin_color: defaults.skinColor,
    status_emoji: null,
    status_text: null,
    status_expires_at: null,
    linkedin_url: null,
    x_handle: null,
    portfolio_url: null,
    updated_at: new Date().toISOString(),
  };

  const row: Record<string, unknown> = {
    github_user_id: githubId,
    archetype: patch.archetype ?? current.archetype,
    shirt_color: patch.shirtColor ?? current.shirt_color,
    hair_color: patch.hairColor ?? current.hair_color,
    skin_color: patch.skinColor ?? current.skin_color,
    linkedin_url: patch.linkedinUrl !== undefined ? patch.linkedinUrl : current.linkedin_url,
    x_handle: patch.xHandle !== undefined ? patch.xHandle : current.x_handle,
    portfolio_url:
      patch.portfolioUrl !== undefined ? patch.portfolioUrl : current.portfolio_url,
    updated_at: new Date().toISOString(),
  };

  if (patch.statusText !== undefined) {
    if (patch.statusText === null) {
      row.status_emoji = null;
      row.status_text = null;
      row.status_expires_at = null;
    } else {
      const hours = patch.statusHours ?? 24;
      const expires = new Date(Date.now() + hours * 3_600_000).toISOString();
      row.status_emoji = patch.statusEmoji ?? "💬";
      row.status_text = patch.statusText.slice(0, STATUS_MAX_CHARS);
      row.status_expires_at = expires;
    }
  } else {
    row.status_emoji = current.status_emoji;
    row.status_text = current.status_text;
    row.status_expires_at = current.status_expires_at;
    if (!statusIsLive(current.status_expires_at, Date.now())) {
      row.status_emoji = null;
      row.status_text = null;
      row.status_expires_at = null;
    }
  }

  try {
    const { data: saved, error: saveError } = await db()
      .from("resident_profiles")
      .upsert(row, { onConflict: "github_user_id" })
      .select(PROFILE_SELECT)
      .single<ResidentRow>();
    if (saveError) {
      if (isMissingResidentTable(saveError.message)) {
        throw new ResidentStoreError(AVATARS_NOT_SET_UP_MESSAGE);
      }
      throw new ResidentStoreError(saveError.message);
    }
    return toProfile(saved, author, Date.now());
  } catch (err) {
    if (err instanceof ResidentStoreError) throw err;
    if (isMissingResidentTable(err)) {
      throw new ResidentStoreError(AVATARS_NOT_SET_UP_MESSAGE);
    }
    throw err;
  }
}

/** Resolves the signed-in GitHub author for avatar reads and writes. */
export async function getResidentAuthor(user: User): Promise<{
  githubId: number;
  username: string;
  avatarUrl: string;
  isBanned: boolean;
} | null> {
  const githubId = getGitHubIdentityId(user);
  if (!githubId) return null;
  const meta = user.user_metadata ?? {};
  return {
    githubId,
    username: String(meta.user_name ?? meta.name ?? ""),
    avatarUrl: String(meta.avatar_url ?? ""),
    isBanned: false,
  };
}
