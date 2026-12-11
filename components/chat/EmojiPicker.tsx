"use client";

import { Smile } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";

/** Developer-flavoured favourites; phones already have an emoji keyboard. */
const EMOJIS = [
  "😀",
  "😂",
  "🥹",
  "😍",
  "🤩",
  "😎",
  "🤓",
  "🫡",
  "🙌",
  "👏",
  "🙏",
  "💪",
  "🤝",
  "👀",
  "🫶",
  "❤️",
  "🔥",
  "🚀",
  "⭐",
  "✨",
  "🎉",
  "🏆",
  "👑",
  "🐐",
  "💯",
  "✅",
  "💡",
  "🧠",
  "💻",
  "⌨️",
  "🐛",
  "🛠️",
  "📦",
  "🌱",
  "🏙️",
  "🌃",
  "☕",
  "🍕",
  "🎯",
  "🌍",
];

/** True on devices with a mouse or trackpad (laptops, desktops). */
function useFinePointer(): boolean {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    setFine(mq.matches);
    const onChange = () => setFine(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return fine;
}

interface EmojiPickerProps {
  /** The text box to insert into, at its cursor. */
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  /** "paper" for the guestbook book, "dark" for the chat panel. */
  tone?: "paper" | "dark";
  /** Which way the grid opens from the button. */
  placement?: "up" | "down";
}

/** A small emoji grid for laptops; hidden on touch devices. */
export function EmojiPicker({
  inputRef,
  value,
  onChange,
  maxLength,
  tone = "dark",
  placement = "up",
}: EmojiPickerProps) {
  const fine = useFinePointer();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  if (!fine) return null;

  const insert = (emoji: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + emoji + value.slice(end);
    if (maxLength && next.length > maxLength) return;
    onChange(next);
    // Put the cursor right after the inserted emoji.
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + emoji.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const paper = tone === "paper";
  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Add emoji"
        aria-expanded={open}
        className={
          paper
            ? "flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 text-stone-600 transition hover:border-amber-600 hover:text-amber-700"
            : "flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/20 text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
        }
      >
        <Smile className="h-4 w-4" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Emoji picker"
          className={`absolute right-0 z-20 grid w-[17.5rem] grid-cols-8 gap-0.5 rounded-xl p-2 shadow-2xl ${
            placement === "up" ? "bottom-full mb-2" : "top-full mt-2"
          } ${
            paper
              ? "border border-stone-300 bg-[#fbf6ea]"
              : "border border-slate-400/25 bg-[#0b1428]/95 backdrop-blur-md"
          }`}
        >
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => insert(emoji)}
              className={`flex h-8 w-8 items-center justify-center rounded-md text-lg transition ${
                paper ? "hover:bg-amber-100" : "hover:bg-slate-700/70"
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
