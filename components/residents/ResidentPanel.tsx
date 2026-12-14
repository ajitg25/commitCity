"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  MessageSquare,
  Palette,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { openCityChat } from "@/components/chat/openChat";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { archetypeSpec } from "@/lib/residents/rules";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import type { ResidentAvatar } from "@/types/resident";

interface ResidentPanelProps {
  resident: ResidentAvatar | null;
  viewerUsername: string | null;
  onClose: () => void;
  onDm?: (username: string, avatarUrl: string | null) => void;
}

const LINK_STYLE =
  "flex items-center justify-center gap-1 rounded-xl border border-slate-400/25 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-700";

/**
 * Slide-over for a clicked street-level avatar: who they are, their status
 * bubble, the links they chose to exchange, and ways to keep talking (city
 * chat or the guestbook on their tower).
 */
export function ResidentPanel({
  resident,
  viewerUsername,
  onClose,
  onDm,
}: ResidentPanelProps) {
  const isViewer =
    viewerUsername !== null &&
    resident?.username.toLowerCase() === viewerUsername;

  return (
    <AnimatePresence>
      {resident && (
        <motion.aside
          key={resident.githubId}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="pointer-events-auto absolute right-4 top-20 z-30 max-h-[calc(100dvh-13.5rem)] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-emerald-400/25 bg-[#070f20]/95 text-slate-100 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          <div
            className="relative flex items-start justify-between gap-3 border-b border-slate-400/15 px-5 py-4"
            style={{
              background: `linear-gradient(135deg, ${resident.shirtColor}35, rgba(9, 18, 36, 0.95))`,
            }}
          >
            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resident.avatarUrl}
                alt={`${resident.username} GitHub avatar`}
                width={56}
                height={56}
                className="h-14 w-14 rounded-2xl border border-white/15 bg-slate-900 object-cover shadow-md"
              />
              <div>
                <h2 className="text-base font-bold text-white">
                  @{resident.username}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                    <Users className="h-3 w-3" />
                    {archetypeSpec(resident.archetype).emoji}{" "}
                    {archetypeSpec(resident.archetype).label} resident
                  </span>
                  {isViewer && (
                    <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                      This is you
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close resident panel"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 p-5">
            {resident.statusText && (
              <p className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2 text-sm text-sky-100">
                {resident.statusEmoji ?? "💬"} {resident.statusText}
              </p>
            )}

            <p className="text-xs leading-relaxed text-slate-300">
              {archetypeSpec(resident.archetype).blurb} Avatars in Gitropolis
              belong to signed-in GitHub users — hang out, say hi in City Chat,
              and exchange the links they chose to share.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://github.com/${resident.username}`}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_STYLE}
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              {resident.xUrl && (
                <a
                  href={resident.xUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className={LINK_STYLE}
                >
                  <span>X / Twitter</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {resident.linkedinUrl && (
                <a
                  href={resident.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className={LINK_STYLE}
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {resident.portfolioUrl && (
                <a
                  href={resident.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className={LINK_STYLE}
                >
                  <span>Portfolio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-400/15 pt-3">
              <button
                type="button"
                onClick={() => openCityChat()}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                City Chat with @{resident.username}
              </button>
              {!isViewer && viewerUsername && (
                <button
                  type="button"
                  onClick={() => {
                    onDm?.(resident.username, resident.avatarUrl);
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  DM @{resident.username} directly
                </button>
              )}
              <Link
                href={getDeveloperYearPath(resident.username)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
              >
                <PendingLinkIcon className="h-3.5 w-3.5 shrink-0 animate-spin">
                  <BookOpen className="h-3.5 w-3.5" />
                </PendingLinkIcon>
                Leave a note on @{resident.username}&apos;s tower
              </Link>
              {isViewer && (
                <Link
                  href="/avatar"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Customize your avatar
                </Link>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
