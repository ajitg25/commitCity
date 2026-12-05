import { Building2, Loader2 } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";

export default function DeveloperProfileLoading() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#070d1a] text-slate-100">
      <Navbar activeRoute="developer" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Syncing 2026 GitHub Tower...</span>
          </div>
          <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-800/80" />
        </div>

        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl">
          <div className="border-b border-slate-400/15 p-4 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 animate-pulse items-center justify-center rounded-2xl bg-slate-800 text-sky-400/60 sm:h-20 sm:w-20">
                  <Building2 className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-800" />
                  <div className="h-4 w-32 animate-pulse rounded-lg bg-slate-800/70" />
                  <div className="h-5 w-44 animate-pulse rounded-full bg-slate-800/60" />
                </div>
              </div>
              <div className="h-16 w-48 animate-pulse rounded-2xl bg-slate-900/70" />
            </div>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-8 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-400/15 bg-slate-900/60"
              />
            ))}
          </div>

          <div className="px-4 pb-8 sm:px-8">
            <div className="h-36 animate-pulse rounded-2xl border border-slate-400/15 bg-slate-900/50" />
          </div>
        </section>
      </main>
    </div>
  );
}
