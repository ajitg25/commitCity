"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { useNavigationFeedback } from "@/components/navigation/NavigationFeedbackProvider";
import { trackDeveloperSearch } from "@/lib/analytics/events";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { triggerHaptic } from "@/lib/ux/haptics";

export function WrappedLookupForm({
  placeholder = "Enter your GitHub username (e.g. ajitg25)",
  buttonLabel = "Get My 2026 Wrap",
  source = "wrapped_form",
}: {
  placeholder?: string;
  buttonLabel?: string;
  source?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { startNavigation } = useNavigationFeedback();
  const [username, setUsername] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsSubmitting(false);
  }, [pathname]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const cleaned = username.trim().replace(/^@/, "");
    const target = cleaned ? getDeveloperYearPath(cleaned) : "/world";

    if (cleaned) {
      trackDeveloperSearch(cleaned, source);
    }
    triggerHaptic("medium");
    setIsSubmitting(true);
    startNavigation(target);
    router.push(target);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 rounded-2xl border border-slate-400/25 bg-[#091224]/92 p-2.5 shadow-2xl sm:flex-row sm:items-center"
    >
      <div className="relative flex flex-1 items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={placeholder}
          aria-label="GitHub username for 2026 wrap"
          className="h-11 w-full rounded-xl bg-slate-900/90 pl-10 pr-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-80"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading Wrap...</span>
          </>
        ) : (
          <>
            <span>{buttonLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
