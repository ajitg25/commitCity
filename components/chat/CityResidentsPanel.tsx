"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Users, X } from "lucide-react";
import { useState } from "react";
import { archetypeSpec } from "@/lib/residents/rules";
import type { CityPresenceEntry } from "@/components/chat/useCityPresence";
import type { ResidentArchetype } from "@/types/resident";

interface CityResidentsPanelProps {
  roster: CityPresenceEntry[];
  /** Lowercase username of the signed-in viewer, or null. */
  viewerUsername: string | null;
  /** Called when the user clicks "DM" on a resident. */
  onDm: (username: string, avatarUrl: string | null) => void;
}

/**
 * "Who's in the city now" panel — floating bottom-left of the world view.
 * Shows every presence entry (guests + signed-in), lets you DM signed-in users.
 */
export function CityResidentsPanel({
  roster,
  viewerUsername,
  onDm,
}: CityResidentsPanelProps) {
  const [open, setOpen] = useState(false);
  const count = roster.length;

  return (
    <div className="pointer-events-auto relative flex flex-col items-start">
      {/* Toggle pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="city-residents-panel"
        className="flex items-center gap-1.5 rounded-2xl border border-emerald-400/30 bg-[#091224]/88 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 sm:text-xs"
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        <Users className="h-3.5 w-3.5" />
        <span>
          {count === 1 ? "1 in city" : `${count} in city`}
        </span>
      </button>

      {/* Roster dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="city-residents-panel"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-10 left-0 z-30 w-72 rounded-2xl border border-emerald-400/25 bg-[#070f20]/97 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-400/15 px-4 py-3">
              <span className="text-xs font-bold text-white">
                In the city now
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto px-2 py-2 [scrollbar-width:thin]">
              {roster.length === 0 ? (
                <p className="px-2 py-3 text-center text-xs text-slate-500">
                  Just you so far.
                </p>
              ) : (
                roster.map((entry) => {
                  const isMe =
                    entry.username !== null &&
                    entry.username === viewerUsername;
                  const spec = archetypeSpec(
                    (entry.archetype as ResidentArchetype) ?? "builder",
                  );
                  const canDm =
                    entry.username !== null &&
                    entry.username !== viewerUsername &&
                    viewerUsername !== null;

                  return (
                    <div
                      key={entry.key}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-slate-800/60"
                    >
                      {/* Avatar circle tinted by shirt colour */}
                      <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 text-sm"
                        style={{ backgroundColor: entry.shirtColor + "55" }}
                      >
                        {spec.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs font-semibold text-white">
                          {entry.username ? `@${entry.username}` : "Guest"}
                          {isMe && (
                            <span className="ml-1 rounded bg-amber-400/25 px-1 py-0.5 text-[9px] font-bold text-amber-300">
                              you
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {spec.label} resident
                        </p>
                      </div>
                      {canDm && (
                        <button
                          type="button"
                          title={`DM @${entry.username}`}
                          onClick={() =>
                            onDm(entry.username!, entry.avatarUrl)
                          }
                          className="flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2 py-1 text-[10px] font-semibold text-sky-300 transition hover:bg-sky-500/25"
                        >
                          <MessageSquare className="h-3 w-3" />
                          DM
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
