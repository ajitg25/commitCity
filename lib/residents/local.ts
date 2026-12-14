/**
 * Device-local avatar persistence. Avatars are open to everyone right now:
 * a visitor becomes visible and roams the street without any login, and the
 * look lives in localStorage until they later link their GitHub account.
 */

import {
  cleanHexColor,
  cleanStatusEmoji,
  cleanStatusText,
  defaultAvatarForUser,
  isResidentArchetype,
} from "@/lib/residents/rules";
import type { LocalAvatarConfig, ResidentProfile } from "@/types/resident";

export const LOCAL_AVATAR_STORAGE_KEY = "gitropolis.avatar";

/** Starter look for visitors with no GitHub id yet (stable per device). */
export function guestAvatarDefaults(): LocalAvatarConfig {
  const seed = 0x5eed0001;
  const defaults = defaultAvatarForUser(seed, "guest");
  return {
    archetype: defaults.archetype,
    shirtColor: defaults.shirtColor,
    hairColor: defaults.hairColor,
    skinColor: defaults.skinColor,
    username: null,
    statusEmoji: null,
    statusText: null,
  };
}

/** Validates unknown JSON (e.g. from localStorage) into a safe config, or null. */
export function sanitizeLocalAvatar(raw: unknown): LocalAvatarConfig | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as Record<string, unknown>;
  const defaults = guestAvatarDefaults();

  const archetype = isResidentArchetype(input.archetype)
    ? input.archetype
    : defaults.archetype;

  const shirtColor = cleanHexColor(input.shirtColor) ?? defaults.shirtColor;
  const hairColor = cleanHexColor(input.hairColor) ?? defaults.hairColor;
  const skinColor = cleanHexColor(input.skinColor) ?? defaults.skinColor;

  const statusTextRaw = cleanStatusText(input.statusText);
  const statusText = statusTextRaw.length > 0 ? statusTextRaw : null;
  const emojiRaw =
    typeof input.statusEmoji === "string" ? cleanStatusEmoji(input.statusEmoji) : "";
  const statusEmoji = statusText ? (emojiRaw.length > 0 ? emojiRaw : "💬") : null;

  const usernameRaw =
    typeof input.username === "string" ? input.username.trim().slice(0, 39) : "";
  const username = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9]))*$/.test(usernameRaw)
    ? usernameRaw
    : null;

  return {
    archetype,
    shirtColor,
    hairColor,
    skinColor,
    username,
    statusEmoji,
    statusText,
  };
}

export function saveLocalAvatar(config: LocalAvatarConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCAL_AVATAR_STORAGE_KEY,
      JSON.stringify(config),
    );
  } catch {
    // Private-mode storage quotas must never break becoming visible.
  }
}

export function loadLocalAvatar(): LocalAvatarConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_AVATAR_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeLocalAvatar(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearLocalAvatar(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOCAL_AVATAR_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

/** Maps a server profile (once GitHub is linked) onto the local config shape. */
export function localAvatarFromProfile(
  profile: ResidentProfile | null,
): LocalAvatarConfig | null {
  if (!profile) return null;
  return {
    archetype: profile.archetype,
    shirtColor: profile.shirtColor,
    hairColor: profile.hairColor,
    skinColor: profile.skinColor,
    username: profile.username,
    statusEmoji: profile.statusEmoji,
    statusText: profile.statusText,
  };
}
