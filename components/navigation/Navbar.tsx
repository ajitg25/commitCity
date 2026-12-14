"use client";

import Link from "next/link";
import { BarChart3, Building2, Globe2, Mail, Trophy, Users } from "lucide-react";
import { GlobalChatButton } from "@/components/chat/GlobalChatButton";
import { useGithubSession } from "@/components/chat/useGithubSession";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";

interface NavbarProps {
  activeRoute?:
    | "home"
    | "world"
    | "leaderboard"
    | "developer"
    | "wrap"
    | "stats"
    | "guide"
    | "contact";
  transparent?: boolean;
}

export function Navbar({ activeRoute = "home", transparent = false }: NavbarProps) {
  const session = useGithubSession();
  const navItems = [
    {
      href: "/github-wrapped-2026",
      label: "2026 Wrap",
      shortLabel: "Wrap",
      key: "wrap",
      icon: Globe2,
    },
    {
      href: "/stats",
      label: "City Stats",
      shortLabel: "Stats",
      key: "stats",
      icon: BarChart3,
    },
    {
      href: "/leaderboard",
      label: "Leaderboard",
      shortLabel: "Ranks",
      key: "leaderboard",
      icon: Trophy,
    },
    {
      href: "/contact",
      label: "Contact",
      shortLabel: "Contact",
      key: "contact",
      icon: Mail,
    },
  ] as const;

  return (
    <header
      className={`z-30 w-full overflow-x-hidden border-b border-slate-400/15 ${
        transparent
          ? "bg-slate-950/65 backdrop-blur-md"
          : "bg-[#081022]/90 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950 shadow-lg shadow-sky-500/25 transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
            <PendingLinkIcon className="h-4 w-4 animate-spin sm:h-5 sm:w-5">
              <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </PendingLinkIcon>
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-white sm:text-base">
              Gitropolis
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-sky-300/80 sm:block">
              2026 Edition
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-w-11 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-medium transition-colors sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm ${
                  isActive
                    ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <PendingLinkIcon className="h-3.5 w-3.5 shrink-0 animate-spin sm:h-4 sm:w-4">
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </PendingLinkIcon>
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}

          {/* Signed-in residents can reach their avatar studio from anywhere. */}
          {!session.loading && session.user && (
            <Link
              href="/avatar"
              className="flex min-w-11 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/15 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
            >
              <Users className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="sm:hidden">Avatar</span>
              <span className="hidden sm:inline">My Avatar</span>
            </Link>
          )}

          <GlobalChatButton />

          <Link
            href="/world"
            className="ml-1 hidden items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-sm font-semibold text-slate-950 shadow-md shadow-amber-500/20 transition hover:bg-amber-300 md:flex"
          >
            <PendingLinkIcon className="h-4 w-4 shrink-0 animate-spin">
              <Globe2 className="h-4 w-4" />
            </PendingLinkIcon>
            <span>Enter World</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
