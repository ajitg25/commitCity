import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, MessagesSquare, ShieldCheck, Sparkles } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";
import { PageFaq } from "@/components/seo/PageFaq";
import {
  JsonLd,
  createFaqSchema,
  createHowToSchema,
} from "@/components/seo/JsonLd";
import { WORLD_CHAT_HREF } from "@/components/chat/openChat";
import {
  MAX_MESSAGE_LENGTH,
  MIN_ACCOUNT_AGE_FOR_LINKS_DAYS,
  MIN_GITHUB_ACCOUNT_AGE_DAYS,
} from "@/lib/chat/rules";
import { CITY_CHAT_FAQ_ITEMS } from "@/lib/seo/page-faq-data";
import { LatestNotes } from "@/components/chat/LatestNotes";
import { listLatestGuestbookNotes } from "@/lib/chat/store";
import { getGitropolisRepository } from "@/lib/db/repository";
import { SITE_URL } from "@/lib/seo/site";

// Shows the latest guestbook notes, so render per request.
export const dynamic = "force-dynamic";

const TITLE = "City Chat & Tower Guestbooks – Chat With Developers";
const DESCRIPTION =
  "Chat live with developers inside a 3D GitHub city. Sign in with GitHub to join City Chat, and leave a note in the guestbook on any developer's tower.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "developer chat",
    "chat with developers",
    "GitHub developer community",
    "developer guestbook",
    "leave a note for a developer",
    "Gitropolis City Chat",
  ],
  alternates: { canonical: "/city-chat" },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "City Chat & Tower Guestbooks · Gitropolis",
    description: DESCRIPTION,
    url: "/city-chat",
  },
  twitter: {
    card: "summary_large_image",
    title: "City Chat & Tower Guestbooks · Gitropolis",
    description:
      "Live chat for every developer in Gitropolis, plus a guestbook on every tower.",
  },
};

const STEPS = [
  {
    name: "Open City Chat",
    text: "Click City Chat on the homepage, in the navbar, or in the 3D world's top bar. The chat opens on the right, over the moving city.",
    url: WORLD_CHAT_HREF,
  },
  {
    name: "Sign in with GitHub",
    text: "Anyone can read the chat. Sign in with GitHub to post; if you are new, your tower is built for you automatically.",
    url: WORLD_CHAT_HREF,
  },
  {
    name: "Leave a note on a developer's tower",
    text: "Hover any tower in the 3D world to see 'Leave a note for @username', click it, and write one note in that developer's guestbook.",
    url: "/world",
  },
] as const;

export default async function CityChatPage() {
  const [latestNotes, developers] = await Promise.all([
    listLatestGuestbookNotes(9),
    getGitropolisRepository().listAllDevelopers().catch(() => []),
  ]);
  const ownerNames = Object.fromEntries(
    developers.map((d) => [d.username.toLowerCase(), d.username]),
  );
  return (
    <SeoGuideShell
      currentPath="/city-chat"
      breadcrumbName="City Chat"
      badgeText="New · City Chat & Tower Guestbooks"
      h1Prefix="Chat With Developers"
      h1Accent="Inside a 3D City."
      intro="Gitropolis turns every developer's 2026 GitHub commits into a tower. Now the city talks too: one live City Chat for everyone, and a guestbook on every tower where you can leave a note for the developers you look up to."
      searchSource="city_chat_page"
      searchPlaceholder="Find a developer's tower (e.g. torvalds)"
      searchButtonLabel="Find Tower"
      activeNav="guide"
      heroActions={
        <>
          <Link
            href={WORLD_CHAT_HREF}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-sky-400 hover:to-indigo-400 sm:text-sm"
          >
            <MessagesSquare className="h-4 w-4" />
            <span>Join City Chat</span>
          </Link>
          <Link
            href="/world"
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25 sm:text-sm"
          >
            <BookOpen className="h-4 w-4" />
            <span>Leave a note on a tower</span>
          </Link>
        </>
      }
    >
      <JsonLd
        data={createHowToSchema(
          STEPS.map((s) => ({ name: s.name, text: s.text, url: s.url })),
          {
            name: "How to join City Chat and leave a note on a developer's tower",
            description: DESCRIPTION,
          },
        )}
      />
      <JsonLd data={createFaqSchema(CITY_CHAT_FAQ_ITEMS)} />

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <MessagesSquare className="h-5 w-5 text-sky-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            City Chat: one room for every developer
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            City Chat is a single live chat for everyone in Gitropolis. It opens
            as a see-through panel on the right, so the 3D city keeps moving
            behind it while you talk. New messages appear instantly, and the
            panel shows how many people are online.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <BookOpen className="h-5 w-5 text-amber-300" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Tower guestbooks: leave a note
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Every developer tower has a guestbook. Hover a tower to see
            &ldquo;Leave a note for @username&rdquo;, click it, and a book opens
            right where you clicked. Notes from visitors are on the left page;
            yours goes on the right. Each person can leave one note per tower,
            and notes also show on the developer&apos;s{" "}
            <code className="text-sky-300">
              /developer/&lt;username&gt;/2026
            </code>{" "}
            profile.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            GitHub users only, built to stop spam
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
            <li>
              • Posting needs a GitHub sign-in; reading is open to everyone.
            </li>
            <li>
              • GitHub accounts must be at least {MIN_GITHUB_ACCOUNT_AGE_DAYS}{" "}
              days old to post.
            </li>
            <li>
              • Links are only allowed from accounts older than{" "}
              {Math.round(MIN_ACCOUNT_AGE_FOR_LINKS_DAYS / 30)} months.
            </li>
            <li>
              • Messages are up to {MAX_MESSAGE_LENGTH} characters, with a short
              send limit.
            </li>
            <li>• No repository access is ever requested.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <Sparkles className="h-5 w-5 text-purple-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Your tower comes with you
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Signing in with GitHub for the first time builds your 2026 tower
            automatically, the same way a username search does, so you appear on
            the skyline and the{" "}
            <Link
              href="/leaderboard"
              className="font-semibold text-sky-300 hover:text-sky-200"
            >
              global leaderboard
            </Link>
            . On laptops, a smiley button adds emojis to your message.
          </p>
        </article>
      </section>

      <LatestNotes notes={latestNotes} variant="list" ownerNames={ownerNames} />

      <section className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
        <h2 className="text-lg font-bold text-white">How to join</h2>
        <ol className="mt-3 space-y-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {STEPS.map((step, i) => (
            <li key={step.name} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300">
                {i + 1}
              </span>
              <span>
                <strong className="text-white">{step.name}.</strong> {step.text}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-slate-400">
          Messages and notes are public. See{" "}
          <Link
            href="/data-and-privacy"
            className="font-semibold text-sky-300 hover:text-sky-200"
          >
            Data &amp; Privacy
          </Link>{" "}
          for what GitHub sign-in stores. Live at{" "}
          <span className="font-mono text-slate-300">
            {SITE_URL.replace(/^https?:\/\//, "")}
          </span>
          .
        </p>
      </section>

      <PageFaq
        id="city-chat-faq"
        heading="City Chat & guestbook questions"
        items={CITY_CHAT_FAQ_ITEMS}
      />
    </SeoGuideShell>
  );
}
