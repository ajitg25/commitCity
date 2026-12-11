"use client";

import { CheckCircle2, Loader2, LogOut, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { EmojiPicker } from "@/components/chat/EmojiPicker";
import { GithubMark } from "@/components/chat/GithubMark";
import { timeAgo, useChatRoom } from "@/components/chat/useChatRoom";
import { MAX_MESSAGE_LENGTH, type ChatMessage } from "@/lib/chat/rules";

interface ChatRoomProps {
  room: string;
  /** Server-rendered messages so the first paint (and crawlers) see real content. */
  initialMessages?: ChatMessage[];
  placeholder: string;
  emptyText: string;
  /** Newest at the bottom with auto-scroll (chat) or newest first (guestbook). */
  layout: "chat" | "guestbook";
  className?: string;
}

export function ChatRoom({
  room,
  initialMessages = [],
  placeholder,
  emptyText,
  layout,
  className = "",
}: ChatRoomProps) {
  const {
    user,
    loading: sessionLoading,
    available,
    signIn,
    signOut,
    messages,
    viewer,
    sending,
    error,
    hasOlder,
    loadingOlder,
    now,
    loadOlder: fetchOlder,
    send: sendMessage,
    alreadySigned: viewerHasPosted,
  } = useChatRoom(room, initialMessages);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

  // Chat layout: keep pinned to the newest message unless the reader scrolled up.
  useEffect(() => {
    if (layout !== "chat" || !stickToBottom.current) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, layout]);

  const loadOlder = async () => {
    stickToBottom.current = false;
    await fetchOlder();
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    stickToBottom.current = true;
    if (await sendMessage(draft)) setDraft("");
  };

  const ordered = layout === "chat" ? messages : [...messages].reverse();
  // Guestbooks take one note per person.
  const alreadySigned = layout === "guestbook" && viewerHasPosted;

  const messageList = (
    <div
      ref={listRef}
      onScroll={(e) => {
        const el = e.currentTarget;
        stickToBottom.current =
          el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      }}
      className={
        layout === "chat"
          ? "min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3"
          : "space-y-3"
      }
    >
      {layout === "chat" && hasOlder && (
        <button
          type="button"
          onClick={loadOlder}
          disabled={loadingOlder}
          className="mx-auto block text-xs text-sky-300 hover:text-sky-200 disabled:opacity-50"
        >
          {loadingOlder ? "Loading…" : "Load older messages"}
        </button>
      )}
      {ordered.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>
      )}
      {ordered.map((m) => {
        return (
          <article key={m.id} className="group flex gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.author_avatar_url}
              alt={`@${m.author_username} GitHub avatar`}
              width={32}
              height={32}
              loading="lazy"
              className="h-8 w-8 shrink-0 rounded-lg border border-white/10 bg-slate-900"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <a
                  href={`https://github.com/${m.author_username}`}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className="truncate font-mono text-xs font-semibold text-sky-300 hover:text-sky-200"
                >
                  @{m.author_username}
                </a>
                <time
                  dateTime={m.created_at}
                  className="shrink-0 text-[10px] font-medium text-emerald-300/90"
                >
                  {timeAgo(m.created_at, now)}
                </time>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-200">
                {m.body}
              </p>
            </div>
          </article>
        );
      })}
      {layout === "guestbook" && hasOlder && (
        <p className="text-center text-xs text-slate-500">
          Showing the latest 50 messages.
        </p>
      )}
    </div>
  );

  const composer = !available ? (
    <p className="text-center text-xs text-slate-500">
      Chat is not available right now.
    </p>
  ) : sessionLoading ? null : !user ? (
    <button
      type="button"
      onClick={() => signIn()}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-slate-200"
    >
      <GithubMark className="h-4 w-4" />
      Sign in with GitHub to post
    </button>
  ) : alreadySigned ? (
    <p className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/25">
      <CheckCircle2 className="h-4 w-4" />
      You&apos;ve left a note here
    </p>
  ) : viewer?.isBanned ? (
    <p className="text-center text-xs text-rose-300">
      Your account can&apos;t post here.
    </p>
  ) : (
    <form onSubmit={send} className="space-y-1.5">
      <div className="flex items-end gap-2">
        <textarea
          ref={draftRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          maxLength={MAX_MESSAGE_LENGTH}
          rows={1}
          placeholder={placeholder}
          aria-label={placeholder}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-slate-400/20 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
        />
        <EmojiPicker
          inputRef={draftRef}
          value={draft}
          onChange={setDraft}
          maxLength={MAX_MESSAGE_LENGTH}
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          aria-label="Send"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white transition hover:bg-sky-400 disabled:opacity-40"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
        {error ? (
          <span className="truncate text-rose-300">{error}</span>
        ) : (
          <span className="flex min-w-0 items-center gap-1.5 text-slate-400">
            {(viewer?.avatarUrl ?? user.user_metadata?.avatar_url) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={viewer?.avatarUrl ?? user.user_metadata?.avatar_url}
                alt=""
                width={16}
                height={16}
                className="h-4 w-4 shrink-0 rounded-full ring-1 ring-sky-400/40"
              />
            )}
            <span className="shrink-0">Posting as</span>
            <span className="truncate font-mono font-semibold text-sky-300">
              @{viewer?.username ?? user.user_metadata?.user_name}
            </span>
          </span>
        )}
        <button
          type="button"
          onClick={signOut}
          className="flex shrink-0 items-center gap-1 rounded-full border border-slate-400/25 px-2.5 py-1 font-medium text-slate-300 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-3 w-3" />
          Sign out
        </button>
      </div>
    </form>
  );

  if (layout === "chat") {
    return (
      <div className={`flex min-h-0 flex-col ${className}`}>
        {messageList}
        <div className="border-t border-slate-400/15 p-3">{composer}</div>
      </div>
    );
  }
  return (
    <div className={`space-y-4 ${className}`}>
      {composer}
      {messageList}
    </div>
  );
}
