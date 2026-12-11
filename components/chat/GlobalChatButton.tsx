"use client";

import { MessagesSquare, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { OPEN_CHAT_EVENT } from "@/components/chat/openChat";
import { GLOBAL_ROOM } from "@/lib/chat/rules";

/**
 * Navbar button that opens the global city chat as a drawer from the right.
 * The drawer is portaled to <body>: the navbar uses backdrop-blur, which would
 * otherwise trap a `position: fixed` child inside the 56px header.
 */
export function GlobalChatButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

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
        className="flex min-w-11 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:bg-slate-800/80 hover:text-white sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
      >
        <MessagesSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        <span>Chat</span>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[80]" role="presentation">
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <aside
              id="global-chat"
              role="dialog"
              aria-modal="true"
              aria-label="City chat"
              className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-400/20 bg-[#091224] shadow-2xl"
            >
              <header className="flex items-center justify-between border-b border-slate-400/15 px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-white">City chat</h2>
                  <p className="text-[11px] text-slate-400">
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
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
