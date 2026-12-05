import { Trophy } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";

export default function LeaderboardLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <Navbar activeRoute="leaderboard" />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <Trophy className="h-3.5 w-3.5 animate-pulse" />
              <span>Loading 2026 Global Rankings...</span>
            </div>
            <div className="h-9 w-72 animate-pulse rounded-xl bg-slate-800/80" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-800/60" />
          </div>
          <div className="h-10 w-44 animate-pulse rounded-xl bg-amber-400/20" />
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-slate-400/15 bg-[#0b1428]"
            />
          ))}
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] p-4 sm:p-6">
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 animate-pulse rounded-xl bg-slate-900/75"
              />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
