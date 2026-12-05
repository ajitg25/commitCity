import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";

export default function Wrapped2026Loading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <Navbar activeRoute="wrap" />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6">
        <section className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            <span>Loading 2026 GitHub Wrapped...</span>
          </div>
          <div className="mx-auto h-12 w-3/4 animate-pulse rounded-2xl bg-slate-800/80" />
          <div className="mx-auto h-16 w-full max-w-xl animate-pulse rounded-2xl bg-slate-800/60" />
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-400/15 bg-[#0b1428]"
            />
          ))}
        </section>
      </main>
    </div>
  );
}
