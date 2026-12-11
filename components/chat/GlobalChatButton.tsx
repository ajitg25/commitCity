"use client";

import { MessagesSquare, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { useOnlineCount } from "@/components/chat/useOnlineCount";
import {
  CHAT_VISIBILITY_EVENT,
  OPEN_CHAT_EVENT,
} from "@/components/chat/openChat";
import { GLOBAL_ROOM } from "@/lib/chat/rules";

/**
 * Navbar button that opens the global city chat as a see-through floating panel.
 * No backdrop: the 3D city keeps moving behind it and the page stays usable.
 * The drawer is portaled to <body>: the navbar uses backdrop-blur, which would
 * otherwise trap a `position: fixed` child inside the 56px header.
 */
export function GlobalChatButton({
  variant = "nav",
}: {
  /** "nav" for the site navbar, "world" for the 3D world's top bar. */
  variant?: "nav" | "world";
} = {}) {
  const [open, setOpen] = useState(false);
  // Mounted on every page (navbar / world bar), so each visitor is counted online.
  const online = useOnlineCount();

  // Arriving from a "/world?chat=1" link: open straight away, then tidy the URL.
  useEffect(() => {
    if (variant !== "world") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("chat") !== "1") return;
    setOpen(true);
    url.searchParams.delete("chat");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [variant]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent(CHAT_VISIBILITY_EVENT, { detail: open }),
    );
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="global-chat"
        className={
          variant === "world"
            ? "flex h-9 items-center gap-1.5 rounded-2xl border border-sky-400/30 bg-[#091224]/88 px-2.5 text-[11px] font-semibold text-sky-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 sm:h-10 sm:px-3.5 sm:text-xs"
            : "flex min-w-11 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:bg-slate-800/80 hover:text-white sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
        }
      >
        {variant === "world" && (
          <span
            className="flex items-center gap-1"
            title={online !== null ? `${online} online` : undefined}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {online !== null && (
              <span className="font-mono text-[11px] font-bold text-emerald-300 sm:text-xs">
                {online}
                <span className="sr-only"> online</span>
              </span>
            )}
          </span>
        )}
        <MessagesSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        {variant === "world" ? (
          <>
            <span className="sm:hidden">Chat</span>
            <span className="hidden sm:inline">City Chat</span>
          </>
        ) : (
          <span>Chat</span>
        )}
      </button>

      {open &&
        createPortal(
          <aside
            id="global-chat"
            role="dialog"
            aria-label="City chat"
            className="fixed inset-x-2 bottom-2 z-[80] flex h-[55dvh] flex-col overflow-hidden rounded-2xl border border-slate-400/25 bg-[#091224]/70 shadow-2xl shadow-black/50 backdrop-blur-sm sm:inset-x-auto sm:bottom-3 sm:right-4 sm:top-16 sm:h-auto sm:w-[24rem]"
          >
            <header className="flex items-center justify-between border-b border-slate-400/15 px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  City chat
                  {online !== null && (
                    <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {online} online
                    </span>
                  )}
                </h2>
                <p className="text-[11px] font-medium text-sky-200/90">
                  Everyone in Gitropolis. Sign in with GitHub to talk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <ChatRoom
              room={GLOBAL_ROOM}
              layout="chat"
              placeholder="Say hi to the city…"
              emptyText="No messages yet. Be the first to say hi!"
              className="flex-1"
            />
          </aside>,
          document.body,
        )}
    </>
  );
}
