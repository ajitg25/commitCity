"use client";

import { MessagesSquare } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CHAT_VISIBILITY_EVENT,
  WORLD_CHAT_HREF,
} from "@/components/chat/openChat";
import { useOnlineCount } from "@/components/chat/useOnlineCount";
import { GLOBAL_ROOM, type ChatMessage } from "@/lib/chat/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

const PREVIEW_COUNT = 5;

/** Live peek at the global chat for the homepage hero. Clicking opens the full chat. */
export function HomeChatPreview({ className = "" }: { className?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const online = useOnlineCount();

  // Step aside while the full chat panel is open in the same spot.
  useEffect(() => {
    const onVisibility = (e: Event) =>
      setChatOpen(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(CHAT_VISIBILITY_EVENT, onVisibility);
    return () =>
      window.removeEventListener(CHAT_VISIBILITY_EVENT, onVisibility);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/chat?room=${GLOBAL_ROOM}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d: { messages: ChatMessage[] }) => {
        if (active) setMessages(d.messages.slice(-PREVIEW_COUNT));
      })
      .catch(() => {});

    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      ?.channel("home-chat-preview")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room=eq.${GLOBAL_ROOM}`,
        },
        (payload) =>
          setMessages((list) =>
            [...list, payload.new as ChatMessage].slice(-PREVIEW_COUNT),
          ),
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
      active = false;
      if (supabase && channel) void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <aside
      aria-label="City chat preview"
      className={`w-full max-w-sm rounded-3xl transition-opacity duration-200 ${chatOpen ? "pointer-events-none opacity-0" : "opacity-100"} border border-slate-400/20 bg-[#091224]/85 p-4 shadow-2xl backdrop-blur-xl ${className}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessagesSquare className="h-4 w-4 text-sky-300" />
          <h2 className="text-sm font-bold text-white">City chat</h2>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          {online !== null ? `${online} online` : "Live"}
        </span>
      </div>

      <ul className="space-y-2.5">
        {messages.length === 0 && (
          <li className="py-4 text-center text-xs text-slate-400">
            Quiet right now. Be the first to say hi!
          </li>
        )}
        {messages.map((m) => (
          <li key={m.id} className="flex gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.author_avatar_url}
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-md border border-white/10"
            />
            <p className="min-w-0 text-xs leading-snug text-slate-200">
              <span className="font-mono font-semibold text-sky-300">
                @{m.author_username}
              </span>{" "}
              <span className="line-clamp-2 break-words">{m.body}</span>
            </p>
          </li>
        ))}
      </ul>

      <Link
        href={WORLD_CHAT_HREF}
        className="mt-4 block w-full rounded-xl bg-sky-500 px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-sky-400"
      >
        Join the chat
      </Link>
    </aside>
  );
}
