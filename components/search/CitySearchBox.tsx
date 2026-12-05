"use client";

import { Loader2, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { trackDeveloperSearch } from "@/lib/analytics/events";
import { triggerHaptic } from "@/lib/ux/haptics";
import type { TowerData } from "@/types/developer";

interface CitySearchBoxProps {
  towers: TowerData[];
  onSelectTower: (tower: TowerData) => void;
  onLookupGitHub?: (username: string) => Promise<void> | void;
  isLookingUp?: boolean;
  placeholder?: string;
}

export function CitySearchBox({
  towers,
  onSelectTower,
  onLookupGitHub,
  isLookingUp = false,
  placeholder = "Search @username, tier, or language...",
}: CitySearchBoxProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const trimmed = query.trim().replace(/^@/, "");

  const matches = useMemo(() => {
    if (!trimmed) {
      return [...towers]
        .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
        .slice(0, 6);
    }
    const q = trimmed.toLowerCase();
    return towers
      .filter(
        (t) =>
          t.developer.username.toLowerCase().includes(q) ||
          t.developer.displayName.toLowerCase().includes(q) ||
          t.developer.primaryLanguage.toLowerCase().includes(q) ||
          t.plotCode.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [towers, trimmed]);

  const exactMatch = useMemo(
    () =>
      towers.find(
        (t) => t.developer.username.toLowerCase() === trimmed.toLowerCase()
      ),
    [towers, trimmed]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    if (exactMatch) {
      trackDeveloperSearch(trimmed, "world_search_cached");
      triggerHaptic("select");
      onSelectTower(exactMatch);
      setOpen(false);
      return;
    }
    if (matches.length > 0 && !onLookupGitHub) {
      triggerHaptic("select");
      onSelectTower(matches[0]);
      setOpen(false);
      return;
    }
    if (onLookupGitHub) {
      trackDeveloperSearch(trimmed, "world_search_live");
      triggerHaptic("medium");
      await onLookupGitHub(trimmed);
      setOpen(false);
    }
  };

  return (
    <div className="relative w-full sm:w-64 md:w-72">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setTimeout(() => setOpen(false), 160);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search GitHub developer"
          className="h-9 w-full rounded-xl border border-slate-400/20 bg-slate-900/85 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-500/25"
        />
      </form>

      {open && (matches.length > 0 || (trimmed && onLookupGitHub)) && (
        <div className="absolute left-0 right-0 top-11 z-30 overflow-hidden rounded-xl border border-slate-400/20 bg-[#091224]/95 shadow-2xl backdrop-blur-xl">
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {trimmed ? "Matching Towers" : "Top Towers in City"}
          </div>
          <ul className="max-h-64 divide-y divide-slate-400/10 overflow-y-auto">
            {matches.map((tower) => (
              <li key={tower.id}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectTower(tower);
                    setQuery(tower.developer.username);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left transition hover:bg-slate-800/80"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-mono text-xs font-semibold text-white">
                        @{tower.developer.username}
                      </p>
                      {tower.cityRank === 1 ? (
                        <span className="shrink-0 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                          👑 #1
                        </span>
                      ) : tower.cityRank === 2 ? (
                        <span className="shrink-0 rounded bg-slate-300/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-100">
                          👑 #2
                        </span>
                      ) : tower.cityRank === 3 ? (
                        <span className="shrink-0 rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-orange-300">
                          👑 #3
                        </span>
                      ) : tower.isTopTen ? (
                        <span className="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-300">
                          #{tower.cityRank}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[11px] text-slate-400">
                      {tower.tierName} • {tower.developer.primaryLanguage}
                    </p>
                  </div>
                  <div className="ml-2 shrink-0 text-right">
                    <span className="block font-mono text-xs font-semibold text-sky-300">
                      {tower.developer.publicCommits.toLocaleString()}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {tower.virtualHeight.toFixed(1)}m
                    </span>
                  </div>
                </button>
              </li>
            ))}

            {trimmed && !exactMatch && onLookupGitHub && (
              <li>
                <button
                  type="button"
                  disabled={isLookingUp}
                  onMouseDown={async (e) => {
                    e.preventDefault();
                    await onLookupGitHub(trimmed);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 bg-sky-500/10 px-3 py-2.5 text-left text-xs font-medium text-sky-300 transition hover:bg-sky-500/20"
                >
                  {isLookingUp ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {isLookingUp
                      ? `Looking up @${trimmed}...`
                      : `Look up GitHub user "@${trimmed}" & place tower`}
                  </span>
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
