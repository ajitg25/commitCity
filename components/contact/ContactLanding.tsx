"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { Bug, Handshake, Lightbulb, Mail, MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import type { DeveloperProfile } from "@/types/developer";

const DynamicCityCanvas = dynamic(
  () => import("@/components/world/CityCanvas").then((mod) => mod.CityCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-gradient-to-b from-sky-950/60 via-[#070d1a] to-[#070d1a]" />
    ),
  }
);

const X_URL = "https://x.com/unfiltered_ajit";
const EMAIL = "ajitg131@gmail.com";

const TOPICS = [
  { icon: Bug, title: "Bug report", text: "Something broken or a wrong tower? Tell me the username and what you saw." },
  { icon: Lightbulb, title: "Feature request", text: "Ideas for the city, wrap or leaderboard are welcome." },
  { icon: Handshake, title: "Collaboration", text: "Partnerships, sponsorships or building something together." },
] as const;

export function ContactLanding({ initialDevelopers }: { initialDevelopers: DeveloperProfile[] }) {
  const world = useMemo(
    () => generateCityWorld({ cityId: "global", developers: initialDevelopers }),
    [initialDevelopers]
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#070d1a] text-slate-50">
      <div className="pointer-events-none fixed inset-0 z-0">
        <DynamicCityCanvas worldData={world} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070d1a]/92 via-[#070d1a]/78 to-[#070d1a]/45" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar activeRoute="contact" transparent />

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1 text-xs font-semibold text-sky-300 backdrop-blur-md">
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Contact &amp; Support</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              Talk to the builder
              <span className="mt-1 block bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-3xl text-transparent sm:text-5xl">
                Bugs, ideas, collabs.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Gitropolis is built by one person. Found a bug, want a feature, or
              want to collaborate? Reach out on X or by email.
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              {TOPICS.map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-400/20 bg-[#091224]/80 p-4 backdrop-blur-xl"
                >
                  <Icon className="h-5 w-5 text-amber-300" />
                  <p className="mt-2 text-sm font-bold text-white">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{text}</p>
                </div>
              ))}
            </div>

            <ContactForm />

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={X_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-300"
              >
                <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>@unfiltered_ajit on X</span>
              </a>
              <a
                href={`mailto:${EMAIL}?subject=Gitropolis`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:bg-slate-800"
              >
                <Mail className="h-4 w-4 text-sky-300" />
                <span>{EMAIL}</span>
              </a>
            </div>
          </div>
        </main>

        <Footer transparent />
      </div>
    </div>
  );
}
