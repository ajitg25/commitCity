"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, LogIn, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useGithubSession } from "@/components/chat/useGithubSession";
import { useDmRoom, timeAgo } from "@/components/chat/useDmRoom";

interface DmDrawerProps {
  /** Username of the person to DM. */
  partnerUsername: string;
  partnerAvatarUrl: string | null;
  onClose: () => void;
}

/**
 * Floating DM window between the signed-in viewer and another resident.
 * Uses the existing chat infrastructure with a dm:<a>:<b> room.
 */
export function DmDrawer({
  partnerUsername,
  partnerAvatarUrl,
  onClose,
}: DmDrawerProps) {
  const session = useGithubSession();
  const myUsername = (session.user?.user_metadata?.user_name as string | undefined) ?? "";
  const dm = useDmRoom(myUsername, partnerUsername);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now);

  // Auto-scroll to newest message.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [dm.messages]);

  // Tick relative timestamps.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const send = async () => {
    if (!draft.trim()) return;
    const ok = await dm.send(draft);
    if (ok) setDraft("");
  };

  const signedIn = !session.loading && Boolean(session.user);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="pointer-events-auto flex h-[420px] w-80 flex-col rounded-2xl border border-sky-400/25 bg-[#070f20]/97 shadow-2xl shadow-black/60 backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-slate-400/15 px-4 py-3">
        {partnerAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={partnerAvatarUrl}
            alt={partnerUsername}
            width={28}
            height={28}
            className="h-7 w-7 rounded-lg border border-white/15 object-cover"
          />
        ) : (
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-700 text-xs font-bold text-sky-300">
            {partnerUsername[0]?.toUpperCase() ?? "?"}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs font-bold text-white">
            @{partnerUsername}
          </p>
          <p className="text-[10px] text-slate-400">Direct message</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close DM"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        className="flex-1 space-y-2 overflow-y-auto px-3 py-3 [scrollbar-width:thin]"
      >
        {!dm.loaded ? (
          <p className="text-center text-xs text-slate-500">Loading…</p>
        ) : dm.messages.length === 0 ? (
          <p className="text-center text-xs text-slate-500">
            No messages yet — say hi!
          </p>
        ) : (
          dm.messages.map((msg) => {
            const isMe = msg.author_username === myUsername;
            return (
              <div
                key={msg.id}
                className={`flex gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={msg.author_avatar_url}
                  alt={msg.author_username}
                  width={24}
                  height={24}
                  className="mt-0.5 h-6 w-6 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col`}>
                  <div
                    className={`rounded-xl px-2.5 py-1.5 text-xs leading-relaxed ${
                      isMe
                        ? "bg-sky-500 text-slate-950"
                        : "bg-slate-800 text-slate-100"
                    }`}
                  >
                    {msg.body}
                  </div>
                  <span className="mt-0.5 text-[10px] text-slate-500">
                    {timeAgo(msg.created_at, now)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Compose */}
      <div className="border-t border-slate-400/15 px-3 py-2.5">
        {!signedIn ? (
          <button
            type="button"
            onClick={() => session.signIn()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign in with GitHub to chat
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex items-end gap-2"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder={`Message @${partnerUsername}…`}
              rows={1}
              className="flex-1 resize-none rounded-xl border border-slate-400/25 bg-slate-900 px-2.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              style={{ minHeight: "2.25rem", maxHeight: "5rem" }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || dm.sending}
              aria-label="Send"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-slate-950 transition hover:bg-sky-400 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        )}
        {dm.error && (
          <p className="mt-1 text-[10px] text-red-300">{dm.error}</p>
        )}
      </div>
    </motion.div>
  );
}
