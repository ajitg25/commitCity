"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useGithubSession } from "@/components/chat/useGithubSession";
import { MESSAGES_PAGE_SIZE, type ChatMessage } from "@/lib/chat/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export interface ChatViewer {
  githubId: number;
  username: string;
  avatarUrl: string;
  isBanned: boolean;
}

function upsertById(list: ChatMessage[], message: ChatMessage): ChatMessage[] {
  if (list.some((m) => m.id === message.id)) return list;
  return [...list, message].sort((a, b) => a.id - b.id);
}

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

/**
 * Everything a chat room or guestbook needs: messages (oldest first), live
 * updates, the signed-in viewer, sending and loading older pages.
 */
export function useChatRoom(room: string, initialMessages: ChatMessage[] = []) {
  const session = useGithubSession();
  const channelSuffix = useId();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [viewer, setViewer] = useState<ChatViewer | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasOlder, setHasOlder] = useState(
    initialMessages.length >= MESSAGES_PAGE_SIZE,
  );
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    const res = await fetch(`/api/chat?room=${encodeURIComponent(room)}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      messages: ChatMessage[];
      viewer: ChatViewer | null;
    };
    setMessages(data.messages);
    setViewer(data.viewer);
    setHasOlder(data.messages.length >= MESSAGES_PAGE_SIZE);
    setLoaded(true);
  }, [room]);

  // Reload when the signed-in user changes so `viewer` is current.
  useEffect(() => {
    if (session.loading) return;
    void load();
  }, [load, session.loading, session.user?.id]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    // Unique per hook instance: two views of the same room must not share a channel.
    const channel = supabase
      .channel(`chat:${room}:${channelSuffix}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room=eq.${room}`,
        },
        (payload) =>
          setMessages((list) => upsertById(list, payload.new as ChatMessage)),
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "chat_messages" },
        (payload) => {
          const id = (payload.old as { id?: number }).id;
          if (id) setMessages((list) => list.filter((m) => m.id !== id));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [room, channelSuffix]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const loadOlder = useCallback(async () => {
    const oldest = messages[0];
    if (!oldest) return;
    setLoadingOlder(true);
    const res = await fetch(
      `/api/chat?room=${encodeURIComponent(room)}&before=${oldest.id}`,
      {
        cache: "no-store",
      },
    );
    if (res.ok) {
      const data = (await res.json()) as { messages: ChatMessage[] };
      setMessages((list) => [...data.messages, ...list]);
      setHasOlder(data.messages.length >= MESSAGES_PAGE_SIZE);
    }
    setLoadingOlder(false);
  }, [messages, room]);

  /** Sends a message; resolves true on success. */
  const send = useCallback(
    async (body: string): Promise<boolean> => {
      const text = body.trim();
      if (!text || sending) return false;
      setSending(true);
      setError(null);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room, body: text }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: ChatMessage;
        error?: string;
      };
      setSending(false);
      if (res.ok && data.message) {
        setMessages((list) => upsertById(list, data.message!));
        return true;
      }
      setError(data.error ?? "Couldn't send. Try again.");
      return false;
    },
    [room, sending],
  );

  const alreadySigned = Boolean(
    viewer && messages.some((m) => m.author_github_id === viewer.githubId),
  );

  return {
    ...session,
    messages,
    viewer,
    loaded,
    sending,
    error,
    hasOlder,
    loadingOlder,
    now,
    loadOlder,
    send,
    alreadySigned,
  };
}
