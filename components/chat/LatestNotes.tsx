import Link from "next/link";
import { BookOpen } from "lucide-react";
import {
  timeAgo,
  towerOwnerFromRoom,
  type ChatMessage,
} from "@/lib/chat/rules";
import { getDeveloperYearPath } from "@/lib/seo/profile";

interface LatestNotesProps {
  notes: ChatMessage[];
  /** "strip" scrolls sideways (leaderboard); "list" is a grid (City Chat page). */
  variant?: "strip" | "list";
  /** Tower owner display names by lowercase username, when known. */
  ownerNames?: Record<string, string>;
  now?: number;
}

/** Newest guestbook notes across the city, each linking to the owner's profile. */
export function LatestNotes({
  notes,
  variant = "strip",
  ownerNames = {},
  now = Date.now(),
}: LatestNotesProps) {
  if (notes.length === 0) return null;
  const items = notes
    .map((m) => ({ m, owner: towerOwnerFromRoom(m.room) }))
    .filter((x): x is { m: ChatMessage; owner: string } => Boolean(x.owner));

  const card = ({ m, owner }: { m: ChatMessage; owner: string }) => (
    <Link
      href={getDeveloperYearPath(ownerNames[owner] ?? owner)}
      className="flex h-full flex-col gap-1.5 rounded-xl border border-amber-300/20 bg-[#1a1410]/70 px-3.5 py-2.5 transition hover:border-amber-300/50 hover:bg-[#241a12]"
    >
      <span className="flex items-center gap-1.5 text-[11px] text-amber-200/80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={m.author_avatar_url}
          alt=""
          width={16}
          height={16}
          loading="lazy"
          className="h-4 w-4 rounded-full"
        />
        <span className="font-mono font-semibold text-sky-300">
          @{m.author_username}
        </span>
        <span>→</span>
        <span className="font-mono font-semibold text-amber-300">
          @{ownerNames[owner] ?? owner}
        </span>
        <span className="ml-auto shrink-0 text-[10px] text-slate-500">
          {timeAgo(m.created_at, now)}
        </span>
      </span>
      <span className="line-clamp-2 font-serif text-sm italic leading-snug text-stone-100">
        &ldquo;{m.body}&rdquo;
      </span>
    </Link>
  );

  return (
    <section aria-labelledby={`latest-notes-${variant}`} className="space-y-3">
      <div className="flex items-center gap-2">
        <BookOpen className="h-3.5 w-3.5 text-amber-300" />
        <h2
          id={`latest-notes-${variant}`}
          className="text-xs font-bold uppercase tracking-widest text-amber-300"
        >
          Latest guestbook notes
        </h2>
        <span className="text-xs text-slate-500">
          · what developers are leaving on each other&apos;s towers
        </span>
      </div>
      {variant === "strip" ? (
        <ul className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {items.map((x) => (
            <li key={x.m.id} className="w-72 shrink-0">
              {card(x)}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((x) => (
            <li key={x.m.id}>{card(x)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
