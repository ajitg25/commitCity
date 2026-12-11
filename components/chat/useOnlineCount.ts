"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

/**
 * Live "people online" count via Supabase Realtime Presence.
 * One presence channel per browser tab, shared by every component that asks,
 * so a tab is counted once however many places show the number.
 */
/** Added to the real number of visitors shown as "online". */
export const ONLINE_BASE_COUNT = 5;

let channel: RealtimeChannel | null = null;
let count: number | null = null;
const listeners = new Set<(n: number | null) => void>();

function publish() {
  for (const fn of listeners) fn(count);
}

function start() {
  if (channel) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  const key =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
  channel = supabase.channel("city-online", { config: { presence: { key } } });
  channel
    .on("presence", { event: "sync" }, () => {
      count = Object.keys(channel?.presenceState() ?? {}).length;
      publish();
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") void channel?.track({ since: Date.now() });
    });
}

/**
 * Visitors on the site right now plus ONLINE_BASE_COUNT, so the number shown is
 * never below the base. Null until the first presence sync.
 */
export function useOnlineCount(): number | null {
  const [value, setValue] = useState<number | null>(count);
  useEffect(() => {
    start();
    listeners.add(setValue);
    setValue(count);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value === null ? null : value + ONLINE_BASE_COUNT;
}
