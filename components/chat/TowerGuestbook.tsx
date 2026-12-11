import { BookOpen } from "lucide-react";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { towerRoom, type ChatMessage } from "@/lib/chat/rules";

interface TowerGuestbookProps {
  username: string;
  initialMessages: ChatMessage[];
}

/** Guestbook on a developer's tower page. Messages are server-rendered, posting needs GitHub login. */
export function TowerGuestbook({
  username,
  initialMessages,
}: TowerGuestbookProps) {
  return (
    <section
      aria-labelledby="guestbook-heading"
      className="mb-6 rounded-3xl border border-slate-400/20 bg-[#0b1428] px-4 py-5 shadow-2xl sm:px-8 sm:py-6"
    >
      <div className="mb-4 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-amber-300" />
        <h2 id="guestbook-heading" className="text-sm font-bold text-white">
          Guestbook
        </h2>
        {initialMessages.length > 0 && (
          <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
            📖 {initialMessages.length}
            {initialMessages.length >= 50 ? "+" : ""} note
            {initialMessages.length === 1 ? "" : "s"}
          </span>
        )}
        <span className="text-xs text-slate-400">
          Leave a note on @{username}&apos;s tower
        </span>
      </div>
      <ChatRoom
        room={towerRoom(username)}
        initialMessages={initialMessages}
        layout="guestbook"
        placeholder={`Write something nice for @${username}…`}
        emptyText="No notes yet. Be the first to sign this guestbook!"
      />
    </section>
  );
}
