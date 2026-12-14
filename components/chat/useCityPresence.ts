"use client";

/**
 * Supabase Realtime Presence on the 'city-residents' channel.
 * Every open tab that has an avatar (guest or signed-in) tracks itself.
 * Everyone sees the same live roster of who is in the city.
 */

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { LocalAvatarConfig } from "@/types/resident";

export interface CityPresenceEntry {
  key: string;
  username: string | null;
  archetype: string;
  shirtColor: string;
  avatarUrl: string | null;
  since: number;
}

let sharedChannel: RealtimeChannel | null = null;
let sharedRoster: CityPresenceEntry[] = [];
const rosterListeners = new Set<(r: CityPresenceEntry[]) => void>();

function publishRoster() {
  for (const fn of rosterListeners) fn(sharedRoster);
}

function syncFromChannel() {
  if (!sharedChannel) return;
  const state = sharedChannel.presenceState<CityPresenceEntry>();
  const entries: CityPresenceEntry[] = [];
  for (const presences of Object.values(state)) {
    for (const p of presences) {
      entries.push(p as unknown as CityPresenceEntry);
    }
  }
  sharedRoster = entries;
  publishRoster();
}

let trackedKey: string | null = null;

function ensureChannel() {
  if (sharedChannel) return sharedChannel;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  sharedChannel = supabase
    .channel("city-residents")
    .on("presence", { event: "sync" }, syncFromChannel)
    .on("presence", { event: "join" }, syncFromChannel)
    .on("presence", { event: "leave" }, syncFromChannel)
    .subscribe();
  return sharedChannel;
}

export function trackSelf(avatar: LocalAvatarConfig | null): void {
  const channel = ensureChannel();
  if (!channel) return;
  if (!avatar) {
    if (trackedKey) {
      void channel.untrack();
      trackedKey = null;
    }
    return;
  }
  if (!trackedKey) {
    trackedKey =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  void channel.track({
    key: trackedKey,
    username: avatar.username ?? null,
    archetype: avatar.archetype,
    shirtColor: avatar.shirtColor,
    avatarUrl: null,
    since: Date.now(),
  } satisfies CityPresenceEntry);
}

/**
 * Returns the live roster of everyone in the city right now (guests + signed-in).
 * Pass `avatar` to track yourself; pass `null` to become invisible again.
 */
export function useCityPresence(avatar: LocalAvatarConfig | null): {
  roster: CityPresenceEntry[];
  count: number;
} {
  const [roster, setRoster] = useState<CityPresenceEntry[]>(sharedRoster);
  const prevAvatar = useRef<LocalAvatarConfig | null>(null);

  useEffect(() => {
    ensureChannel();
    rosterListeners.add(setRoster);
    setRoster(sharedRoster);
    return () => {
      rosterListeners.delete(setRoster);
    };
  }, []);

  useEffect(() => {
    const changed =
      avatar?.archetype !== prevAvatar.current?.archetype ||
      avatar?.shirtColor !== prevAvatar.current?.shirtColor ||
      avatar?.username !== prevAvatar.current?.username;
    if (changed) {
      prevAvatar.current = avatar;
      trackSelf(avatar);
    }
  }, [avatar]);

  return { roster, count: roster.length };
}
