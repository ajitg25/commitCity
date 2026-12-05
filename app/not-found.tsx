import Link from "next/link";
import { ArrowLeft, Compass, Sparkles } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";
import { WrappedLookupForm } from "@/components/search/WrappedLookupForm";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="w-full rounded-3xl border border-slate-400/20 bg-[#0b1428] p-8 shadow-2xl">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>404 — Tower Not Found</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
            Plot Not Found in Gitropolis
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            We couldn&apos;t find that page or public GitHub username. Search any
            valid public GitHub username below to build their 2026 tower.
          </p>

          <div className="mt-6 text-left">
            <WrappedLookupForm source="not_found_page" />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/world"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Compass className="h-4 w-4" />
              <span>Explore 3D World</span>
            </Link>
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
      <Footer />
    </div>
  );
}
