"use client";

import Link from "next/link";
import { ArrowLeft, RotateCw, TrafficCone } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="w-full rounded-3xl border border-slate-400/20 bg-[#0b1428] p-8 shadow-2xl">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
            <TrafficCone className="h-3.5 w-3.5" />
            <span>Temporary problem</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
            The City Is Busy Right Now
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            We couldn&apos;t load this just now. Your tower is not gone, so please
            try again in a moment.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              <RotateCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back Home</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
