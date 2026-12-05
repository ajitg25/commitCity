"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";

export function WrappedLookupForm({
  placeholder = "Enter your GitHub username (e.g. ajitg25)",
  buttonLabel = "Get My 2026 Wrap",
}: {
  placeholder?: string;
  buttonLabel?: string;
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim().replace(/^@/, "");
    if (!cleaned) {
      router.push("/world");
      return;
    }
    router.push(`/developer/${encodeURIComponent(cleaned)}`);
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
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
      >
        <span>{buttonLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
