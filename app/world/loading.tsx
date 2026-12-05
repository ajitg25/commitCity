import { Building2, Compass } from "lucide-react";

export default function WorldLoading() {
  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#070d1a] px-4 text-slate-100">
      {/* Skeleton HUD Top Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 sm:p-4">
        <div className="h-12 w-56 animate-pulse rounded-2xl border border-slate-400/15 bg-[#091224]/80" />
        <div className="hidden h-11 w-64 animate-pulse rounded-2xl border border-slate-400/15 bg-[#091224]/80 sm:block" />
      </div>

      {/* Center Animated Metropolis Loader */}
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-2 border-sky-400/30 border-t-sky-400" />
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300">
            <Compass className="h-5 w-5 animate-pulse" />
          </div>
        </div>
        <div className="space-y-1">
          <p className="flex items-center justify-center gap-2 text-sm font-bold tracking-wide text-white sm:text-base">
            <Building2 className="h-4 w-4 text-amber-300" />
            <span>Entering Global Gitropolis...</span>
          </p>
          <p className="text-xs text-slate-400">
            Preparing 3D skyline, districts, and developer towers
          </p>
        </div>
      </div>

      {/* Skeleton HUD Bottom Bar */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between sm:inset-x-4 sm:bottom-4">
        <div className="h-10 w-64 animate-pulse rounded-2xl border border-slate-400/15 bg-[#091224]/80" />
        <div className="hidden h-36 w-36 animate-pulse rounded-2xl border border-slate-400/15 bg-[#091224]/80 sm:block" />
      </div>
    </div>
  );
}
