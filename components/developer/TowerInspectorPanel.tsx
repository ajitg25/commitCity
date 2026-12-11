"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ArrowUpRight,
  Building2,
  Code2,
  Crown,
  Flame,
  GitCommitHorizontal,
  Layers,
  MapPin,
  ShieldCheck,
  Trophy,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { TowerGuestbookBook } from "@/components/chat/TowerGuestbookBook";
import { ShareTowerActions } from "@/components/developer/ShareTowerActions";
import {
  PendingLinkIcon,
  PendingLinkLabel,
} from "@/components/navigation/LinkPendingIndicator";
import { DISTRICT_SPECS } from "@/constants/districts";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import type { TowerData } from "@/types/developer";

interface TowerInspectorPanelProps {
  tower: TowerData | null;
  onClose: () => void;
  /** Bumped (n) on each tower click; opens the guestbook from screen point x,y. */
  bookRequest?: { x: number; y: number; n: number } | null;
}

export function TowerInspectorPanel({
  tower,
  onClose,
  bookRequest = null,
}: TowerInspectorPanelProps) {
  const [bookOpen, setBookOpen] = useState(false);
  const [bookOrigin, setBookOrigin] = useState<{ x: number; y: number } | null>(
    null,
  );
  // Close the book when a different tower is picked (set during render, not in
  // an effect, so the book's own "reopen after login" effect isn't overridden).
  const towerId = tower?.id ?? null;
  const [bookTowerId, setBookTowerId] = useState(towerId);
  if (bookTowerId !== towerId) {
    setBookTowerId(towerId);
    setBookOpen(false);
  }
  // A tower click asks for the book: open it from where the visitor clicked.
  const [seenBookRequest, setSeenBookRequest] = useState(bookRequest?.n ?? 0);
  if (bookRequest && bookRequest.n !== seenBookRequest) {
    setSeenBookRequest(bookRequest.n);
    setBookOrigin({ x: bookRequest.x, y: bookRequest.y });
    setBookOpen(true);
  }

  return (
    <AnimatePresence>
      {tower && (
        <motion.aside
          key={tower.id}
          initial={{ opacity: 1, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="pointer-events-auto absolute right-4 top-20 z-20 max-h-[calc(100dvh-13.5rem)] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-slate-400/25 bg-[#070f20]/95 text-slate-100 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          {/* Header Banner */}
          <div
            className="relative flex items-start justify-between gap-3 border-b border-slate-400/15 px-5 py-4"
            style={{
              background: `linear-gradient(135deg, ${tower.primaryColor}30, rgba(9, 18, 36, 0.95))`,
            }}
          >
            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tower.developer.avatarUrl}
                alt={`${tower.developer.displayName} (@${tower.developer.username}) GitHub avatar`}
                width={56}
                height={56}
                className="h-14 w-14 rounded-2xl border border-white/15 bg-slate-900 object-cover shadow-md"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white">
                    {tower.developer.displayName}
                  </h2>
                </div>
                <p className="font-mono text-xs text-sky-300">
                  @{tower.developer.username}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-950"
                    style={{
                      backgroundColor: getBuildingTier(
                        tower.developer.publicCommits,
                      ).badgeColor,
                    }}
                  >
                    <Layers className="h-3 w-3" />
                    Tier {tower.tier} • {tower.tierName}
                  </span>

                  {tower.cityRank === 1 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                      <Crown className="h-3 w-3 text-amber-300" />
                      #1 Gold Crown
                    </span>
                  ) : tower.cityRank === 2 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/50 bg-slate-300/15 px-2 py-0.5 text-[11px] font-bold text-slate-100">
                      <Crown className="h-3 w-3 text-slate-200" />
                      #2 Silver Crown
                    </span>
                  ) : tower.cityRank === 3 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/50 bg-orange-500/18 px-2 py-0.5 text-[11px] font-bold text-orange-200">
                      <Crown className="h-3 w-3 text-orange-300" />
                      #3 Bronze Crown
                    </span>
                  ) : tower.isTopTen ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                      <Trophy className="h-3 w-3 text-sky-300" />
                      Top 10 • #{tower.cityRank}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                      Rank #{tower.cityRank}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close developer panel"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stats Grid */}
          <div className="space-y-4 p-5">
            <p className="text-xs leading-relaxed text-slate-300">
              {tower.developer.bio}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-400/15 bg-slate-900/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <GitCommitHorizontal className="h-3.5 w-3.5 text-sky-400" />
                  <span>{tower.year} Public Commits</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-white">
                  {tower.developer.publicCommits.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-slate-400/15 bg-slate-900/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Building2 className="h-3.5 w-3.5 text-amber-400" />
                  <span>Tower Height</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-amber-300">
                  {tower.virtualHeight.toFixed(1)}m
                </p>
              </div>

              <div className="rounded-xl border border-slate-400/15 bg-slate-900/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Code2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Primary Stack</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-white">
                  {tower.developer.primaryLanguage}
                </p>
              </div>

              <div className="rounded-xl border border-slate-400/15 bg-slate-900/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Flame className="h-3.5 w-3.5 text-orange-400" />
                  <span>Active Streak</span>
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {tower.developer.streakDays} days
                </p>
              </div>
            </div>

            {/* Plot & District Location */}
            <div className="rounded-xl border border-slate-400/15 bg-slate-900/60 p-3 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-sky-400" />
                  {DISTRICT_SPECS[tower.districtType].label}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                  Ring {tower.ring}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>Persistent Plot ID</span>
                <span className="font-mono text-slate-200">
                  {tower.plotCode}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>Latest Public Repo</span>
                <span className="max-w-[180px] truncate font-mono text-slate-200">
                  {tower.developer.topRepo}
                </span>
              </div>
            </div>

            {/* Data Source Transparency Badge */}
            <div
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] ${
                tower.developer.dataQuality === "verified"
                  ? "bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25"
                  : "bg-sky-500/12 text-sky-200 ring-1 ring-sky-500/25"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                {tower.developer.dataQuality === "verified"
                  ? "Verified 2026 public GitHub commit count."
                  : tower.developer.dataQuality === "estimated"
                    ? "2026 public GitHub activity data."
                    : "2026 profile data is not verified."}
              </span>
            </div>

            <TowerGuestbookBook
              key={tower.developer.username}
              username={tower.developer.username}
              open={bookOpen}
              origin={bookOrigin}
              onOpenChange={setBookOpen}
            />

            {/* Pinned to the bottom of the card so actions never need scrolling */}
            <div className="sticky bottom-0 -mx-5 -mb-4 space-y-2 border-t border-slate-400/15 bg-[#070f20] px-5 pb-4 pt-3">
              <button
                type="button"
                onClick={() => {
                  setBookOrigin(null);
                  setBookOpen(true);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Sign @{tower.developer.username}&apos;s Guestbook
              </button>

              {/* Share Actions */}
              <ShareTowerActions tower={tower} compact />

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <Link
                  href={getDeveloperYearPath(tower.developer.username)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                >
                  <PendingLinkIcon className="h-3.5 w-3.5 shrink-0 animate-spin">
                    <Building2 className="h-3.5 w-3.5" />
                  </PendingLinkIcon>
                  <PendingLinkLabel
                    idle="Open Developer Profile"
                    pendingText="Opening Profile..."
                  />
                </Link>

                <a
                  href={tower.developer.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-400/25 bg-slate-800/80 px-3 py-2.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
