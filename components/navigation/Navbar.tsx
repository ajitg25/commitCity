"use client";

import Link from "next/link";
import { Building2, Compass, Globe2, Trophy } from "lucide-react";

interface NavbarProps {
  activeRoute?: "home" | "world" | "leaderboard" | "developer";
  transparent?: boolean;
}

export function Navbar({ activeRoute = "home", transparent = false }: NavbarProps) {
  const navItems = [
    { href: "/world", label: "Explore World", key: "world", icon: Compass },
    { href: "/leaderboard", label: "Leaderboard", key: "leaderboard", icon: Trophy },
  ] as const;

  return (
    <header
      className={`z-30 w-full border-b border-slate-400/15 ${
        transparent
          ? "bg-slate-950/65 backdrop-blur-md"
          : "bg-[#081022]/90 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950 shadow-lg shadow-sky-500/25 transition-transform group-hover:scale-105">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-white">
              CommitCity
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-sky-300/80">
              2026 Edition
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/world?city=bengaluru"
            className="ml-1 hidden items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-sm font-semibold text-slate-950 shadow-md shadow-amber-500/20 transition hover:bg-amber-300 sm:flex"
          >
            <Globe2 className="h-4 w-4" />
            <span>Enter City</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
