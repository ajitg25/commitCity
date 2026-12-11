"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Feather, Loader2, LogOut, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { EmojiPicker } from "@/components/chat/EmojiPicker";
import { GithubMark } from "@/components/chat/GithubMark";
import { timeAgo, useChatRoom } from "@/components/chat/useChatRoom";
import { MAX_MESSAGE_LENGTH, towerRoom } from "@/lib/chat/rules";

interface TowerGuestbookBookProps {
  username: string;
  /** Controlled open state, so the tower panel's button can open the book too. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Screen point the book flies out from (the tower click); centre when null. */
  origin?: { x: number; y: number } | null;
}

const OPEN_AFTER_LOGIN_PARAM = "guestbook";

/**
 * A tower's guestbook as an open book that flies out from where the tower was
 * clicked: notes on the left page, "sign" on the right page.
 */
export function TowerGuestbookBook({
  username,
  open,
  onOpenChange,
  origin = null,
}: TowerGuestbookBookProps) {
  const room = towerRoom(username);
  const gb = useChatRoom(room);
  const [draft, setDraft] = useState("");
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [justSigned, setJustSigned] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Coming back from GitHub login: reopen this tower's book.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get(OPEN_AFTER_LOGIN_PARAM) !== "1") return;
    if (url.searchParams.get("focus")?.toLowerCase() !== username.toLowerCase())
      return;
    onOpenChange(true);
    url.searchParams.delete(OPEN_AFTER_LOGIN_PARAM);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [username, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && onOpenChange(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const signInHere = () =>
    gb.signIn(
      `/world?focus=${encodeURIComponent(username)}&${OPEN_AFTER_LOGIN_PARAM}=1`,
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await gb.send(draft)) {
      setDraft("");
      setJustSigned(true);
    }
  };

  const notes = [...gb.messages].reverse();
  const count = gb.messages.length;

  if (!mounted) return null;

  const signPage = (
    <div className="flex h-full flex-col">
      <p className="font-serif text-xs uppercase tracking-[0.2em] text-stone-500">
        Your note
      </p>
      <h3 className="mt-1 font-serif text-xl font-bold text-stone-800 sm:text-2xl">
        Leave a note for @{username}
      </h3>

      <div className="mt-4 flex-1">
        {!gb.available ? (
          <p className="text-sm text-stone-500">
            Guestbooks are not available right now.
          </p>
        ) : gb.loading ? (
          <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
        ) : !gb.user ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-stone-600">
              Only GitHub developers can leave notes. Sign in, write one note,
              and it stays on this tower for good.
            </p>
            <button
              type="button"
              onClick={signInHere}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-stone-700"
            >
              <GithubMark className="h-4 w-4" />
              Sign in with GitHub
            </button>
          </div>
        ) : gb.alreadySigned ? (
          <div className="space-y-2">
            <p className="flex items-center gap-2 font-serif text-lg font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              {justSigned
                ? "Note left! Thanks for visiting."
                : "You left a note in this book."}
            </p>
            <p className="text-sm text-stone-600">
              One note per visitor. Yours is on the left page.
            </p>
          </div>
        ) : gb.viewer?.isBanned ? (
          <p className="text-sm text-rose-700">
            Your account can&apos;t sign guestbooks.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="relative">
              <textarea
                ref={noteRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
                rows={5}
                autoFocus
                placeholder={`Dear @${username}, …`}
                aria-label={`Your note for @${username}`}
                className="w-full resize-none rounded-lg border border-stone-300 bg-[repeating-linear-gradient(transparent,transparent_27px,#d6c7a8_28px)] px-3 py-1.5 pr-12 font-serif text-[15px] leading-7 text-stone-800 placeholder:text-stone-400 focus:border-amber-600 focus:outline-none"
              />
              <div className="absolute bottom-2.5 right-2">
                <EmojiPicker
                  inputRef={noteRef}
                  value={draft}
                  onChange={setDraft}
                  maxLength={MAX_MESSAGE_LENGTH}
                  tone="paper"
                />
              </div>
            </div>
            {gb.error && (
              <p className="text-xs font-semibold text-rose-700">{gb.error}</p>
            )}
            <button
              type="submit"
              disabled={gb.sending || !draft.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-amber-500 disabled:opacity-40"
            >
              {gb.sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Feather className="h-4 w-4" />
              )}
              Leave note
            </button>
            <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
              <span className="flex min-w-0 items-center gap-1.5">
                {gb.viewer?.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={gb.viewer.avatarUrl}
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4 rounded-full"
                  />
                )}
                Signing as
                <span className="truncate font-mono font-semibold text-stone-800">
                  @{gb.viewer?.username ?? gb.user.user_metadata?.user_name}
                </span>
              </span>
              <button
                type="button"
                onClick={() => gb.signOut()}
                className="flex shrink-0 items-center gap-1 rounded-full border border-stone-300 px-2.5 py-1 font-medium text-stone-600 transition hover:border-rose-400 hover:text-rose-700"
              >
                <LogOut className="h-3 w-3" />
                Sign out
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  const notesPage = (
    <div className="flex h-full min-h-0 flex-col">
      <p className="font-serif text-xs uppercase tracking-[0.2em] text-stone-500">
        Guestbook of
      </p>
      <h3 className="mt-1 font-serif text-xl font-bold text-stone-800 sm:text-2xl">
        @{username}
      </h3>
      <p className="text-xs text-stone-500">
        {count === 0
          ? "No notes yet"
          : `${count} note${count === 1 ? "" : "s"} from visitors`}
      </p>
      <ol className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {notes.length === 0 && (
          <li className="font-serif text-sm italic text-stone-500">
            The first page is blank. Be the first to write here!
          </li>
        )}
        {notes.map((m) => (
          <li
            key={m.id}
            className="border-b border-dashed border-stone-300 pb-3 last:border-0"
          >
            <p className="whitespace-pre-wrap break-words font-serif text-[15px] italic leading-relaxed text-stone-800">
              “{m.body}”
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-500">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.author_avatar_url}
                alt=""
                width={16}
                height={16}
                loading="lazy"
                className="h-4 w-4 rounded-full"
              />
              <a
                href={`https://github.com/${m.author_username}`}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="font-mono font-semibold text-stone-700 hover:text-amber-700"
              >
                — @{m.author_username}
              </a>
              <span>· {timeAgo(m.created_at, gb.now)}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );

  // Offset from the book's resting centre back to the click point, so it can
  // grow out of (and shrink back into) the tower that was clicked.
  const fly = origin
    ? {
        x: origin.x - window.innerWidth / 2,
        y:
          origin.y -
          (window.matchMedia("(min-width: 640px)").matches
            ? window.innerHeight / 2
            : window.innerHeight * 0.6),
      }
    : null;

  const book = (
    <motion.div
      key={`book-${username}`}
      className="pointer-events-auto fixed inset-0 z-[85] flex items-end justify-center p-3 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Light scrim: the city stays visible and moving behind the book. */}
      <button
        type="button"
        aria-label="Close guestbook"
        onClick={() => onOpenChange(false)}
        className="absolute inset-0 bg-slate-950/35"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`@${username}'s guestbook`}
        initial={
          fly
            ? { opacity: 0, scale: 0.06, x: fly.x, y: fly.y, rotate: -10 }
            : { opacity: 0, scale: 0.85, rotateX: 18, y: 30 }
        }
        animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0, rotateX: 0 }}
        exit={
          fly
            ? { opacity: 0, scale: 0.06, x: fly.x, y: fly.y, rotate: -10 }
            : { opacity: 0, scale: 0.9, y: 30 }
        }
        transition={{ type: "spring", stiffness: 210, damping: 24 }}
        style={{ transformPerspective: 1200 }}
        className="relative w-full max-w-3xl rounded-2xl bg-gradient-to-br from-[#8b4a24] to-[#4a230e] p-2 shadow-2xl shadow-black/60 sm:p-3"
      >
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close guestbook"
          className="absolute -right-2 -top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white shadow-lg ring-2 ring-amber-200/40 transition hover:bg-stone-700"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="grid max-h-[80dvh] overflow-hidden rounded-xl bg-[#f6eedc] sm:max-h-[70vh] sm:grid-cols-2">
          {/* Sign page first on phones, right-hand page on desktop. */}
          <section className="order-1 overflow-y-auto p-5 sm:order-2 sm:p-7 sm:shadow-[inset_12px_0_18px_-12px_rgba(60,35,15,0.35)]">
            {signPage}
          </section>
          <section className="order-2 flex min-h-[14rem] flex-col overflow-hidden border-t border-stone-300 p-5 sm:order-1 sm:border-r sm:border-t-0 sm:p-7 sm:shadow-[inset_-12px_0_18px_-12px_rgba(60,35,15,0.35)]">
            {notesPage}
          </section>
        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(
    <AnimatePresence>{open && book}</AnimatePresence>,
    document.body,
  );
}
