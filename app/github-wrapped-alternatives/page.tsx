import type { Metadata } from "next";
import Link from "next/link";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";
import {
  createFaqSchema,
  createSoftwareAppSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { PageFaq } from "@/components/seo/PageFaq";
import { ALTERNATIVES_FAQ_ITEMS } from "@/lib/seo/page-faq-data";
import { SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "GitHub Wrapped Alternatives 2026 – Compared",
  description:
    "Compare 2026 GitHub Wrapped options: Gitropolis, GitHub Skyline, and README stats cards across login needs, privacy, sharing, and best use cases.",
  alternates: { canonical: "/github-wrapped-alternatives" },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "GitHub Wrapped Alternatives 2026 · Gitropolis",
    description:
      "How Gitropolis, GitHub Skyline and README stats cards compare for a 2026 GitHub recap.",
    url: "/github-wrapped-alternatives",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "GitHub Wrapped Alternatives 2026 · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Wrapped Alternatives 2026 · Gitropolis",
    description:
      "How Gitropolis, GitHub Skyline and README stats cards compare for a 2026 GitHub recap.",
    images: ["/opengraph-image"],
  },
};

const ROWS: readonly { label: string; values: readonly [string, string, string] }[] = [
  {
    label: "What you get",
    values: [
      "A 3D tower in a shared city, a heatmap, streaks and a PNG share card",
      "A 3D model of a contribution graph, viewable and printable",
      "A small embeddable stats image for your profile README",
    ],
  },
  {
    label: "Login needed",
    values: ["No, any public username", "No, enter a username and a year", "No, but you add it to your own README"],
  },
  {
    label: "Look up other people",
    values: ["Yes, any public username", "Yes, any public username", "Only with their username in the card URL"],
  },
  {
    label: "Private contributions",
    values: ["Never counted", "Based on the contribution graph GitHub shows", "Depends on the card and token used"],
  },
  {
    label: "Leaderboard and comparison",
    values: ["Yes, global 2026 leaderboard", "No", "No"],
  },
  {
    label: "Best for",
    values: [
      "A recap with rank, tiers, comparison with friends and an X share card",
      "A physical or 3D keepsake of your year",
      "A permanent badge on your GitHub profile",
    ],
  },
];

const COLUMNS = ["Gitropolis", "GitHub Skyline", "README stats cards"] as const;

export default function GitHubWrappedAlternativesPage() {
  return (
    <SeoGuideShell
      currentPath="/github-wrapped-alternatives"
      breadcrumbName="GitHub Wrapped Alternatives"
      badgeText="2026 Comparison"
      h1Prefix="GitHub Wrapped Alternatives 2026:"
      h1Accent="Which One Fits You?"
      intro="There are a few ways to turn your GitHub activity into a year-end recap. This page compares Gitropolis, GitHub Skyline and README stats cards on login, privacy, sharing and what each is best at."
      searchSource="alternatives_page"
      searchPlaceholder="Try Gitropolis: enter a GitHub username..."
      searchButtonLabel="Get My 2026 Wrap"
      activeNav="guide"
    >
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis — GitHub Wrapped Alternatives 2026",
          url: `${SITE_URL}/github-wrapped-alternatives`,
          description:
            "Comparison of tools for a 2026 GitHub Wrapped or year in review, including Gitropolis, GitHub Skyline and README stats cards.",
        })}
      />
      <JsonLd data={createFaqSchema(ALTERNATIVES_FAQ_ITEMS)} />

      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-white">
          Short answer
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          If you want a free 2026 recap with a rank, tiers and a shareable card
          inside a shared 3D city, use Gitropolis. If you want a 3D-printable
          model of your contribution graph, use GitHub Skyline. If you want a small stats
          badge that stays on your profile all year, use a README stats card.
          They solve different problems, so many people use more than one.
        </p>
      </section>

      <section className="overflow-x-auto rounded-3xl border border-slate-400/20 bg-[#0b1428] p-4 sm:p-6">
        <h2 className="px-2 text-xl font-extrabold text-white">
          Side-by-side comparison
        </h2>
        <table className="mt-4 w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-400/20 text-slate-400">
              <th scope="col" className="p-3 font-semibold">Feature</th>
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className="p-3 font-bold text-white">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-b border-slate-400/10 align-top">
                <th scope="row" className="p-3 font-semibold text-slate-300">
                  {row.label}
                </th>
                {row.values.map((v, i) => (
                  <td key={i} className="p-3 leading-relaxed text-slate-300">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 px-2 text-[11px] text-slate-500">
          Comparison reflects how each tool works at the time of writing
          (December 2026). Features of third-party tools can change.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <h2 className="text-base font-bold text-white">Choose Gitropolis if</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            <li>• You want a recap with stats, not just a graph shape</li>
            <li>• You like leaderboards and comparing with friends</li>
            <li>• You want a shareable card for X</li>
          </ul>
        </article>
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <h2 className="text-base font-bold text-white">Choose GitHub Skyline if</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            <li>• You want a physical or printable model of your year</li>
            <li>• You prefer a GitHub-made experience</li>
            <li>• You mainly care about the shape of your contribution graph</li>
          </ul>
        </article>
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <h2 className="text-base font-bold text-white">Choose a README card if</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            <li>• You want a badge on your profile all year</li>
            <li>• You are comfortable editing your README</li>
            <li>• You want something small rather than a full recap</li>
          </ul>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-white">
          How Gitropolis counts your year
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Gitropolis uses public 2026 commits only and converts them to a tower
          height with H = 5 + 7.2 * (log10(commits + 1) ^ 1.65). The full
          method is on{" "}
          <Link href="/how-it-works" className="font-semibold text-sky-300 hover:text-sky-200">
            How It Works
          </Link>{" "}
          and what is and is not collected is on{" "}
          <Link href="/data-and-privacy" className="font-semibold text-sky-300 hover:text-sky-200">
            Data &amp; Privacy
          </Link>
          .
        </p>
      </section>

      <PageFaq
        id="alternatives-faq"
        heading="GitHub Wrapped alternatives: common questions"
        items={ALTERNATIVES_FAQ_ITEMS}
      />
    </SeoGuideShell>
  );
}
