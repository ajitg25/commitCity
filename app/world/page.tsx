import type { Metadata } from "next";
import {
  JsonLd,
  createBreadcrumbSchema,
  createSoftwareAppSchema,
} from "@/components/seo/JsonLd";
import { WorldExplorer } from "@/components/world/WorldExplorer";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { SITE_URL } from "@/lib/seo/site";
import type { CameraMode } from "@/types/game";

export const dynamic = "force-dynamic";

interface WorldPageProps {
  searchParams: Promise<{ focus?: string; mode?: string }>;
}

export async function generateMetadata({
  searchParams,
}: WorldPageProps): Promise<Metadata> {
  const params = await searchParams;
  const hasParams = Boolean(params.focus || params.mode);

  const focusName = params.focus?.trim().replace(/^@/, "");
  let focused: Awaited<
    ReturnType<ReturnType<typeof getGitropolisRepository>["getDeveloperByUsername"]>
  > = null;
  if (focusName) {
    try {
      focused = await getGitropolisRepository().getDeveloperByUsername(focusName);
    } catch {
      focused = null;
    }
  }

  const title = focused
    ? `${focused.displayName} (@${focused.username}) — 2026 Gitropolis Tower`
    : "3D World Explorer · Gitropolis";
  const description = focused
    ? `${focused.publicCommits.toLocaleString()} public 2026 commits. Fly to ${focused.displayName}'s tower in the Gitropolis 3D developer city.`
    : "Fly through the 2026 procedural 3D GitHub skyline, search developers, and inspect persistent towers.";
  const images = focused
    ? [
        {
          url: `/api/og/${encodeURIComponent(focused.username)}`,
          width: 1200,
          height: 630,
        },
      ]
    : undefined;

  return {
    title: focused ? title : "3D World Explorer",
    description:
      "Explore the 2026 Gitropolis 3D developer city. Orbit, free-fly, or take an autopilot skyline tour through GitHub contributor towers across four districts.",
    alternates: {
      canonical: "/world",
    },
    ...(hasParams ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      siteName: "Gitropolis",
      title,
      description,
      url: focused ? `/world?focus=${encodeURIComponent(focused.username)}` : "/world",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

export default async function WorldPage({ searchParams }: WorldPageProps) {
  const params = await searchParams;
  const repo = getGitropolisRepository();
  const developers = await repo.listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers });
  const mode: CameraMode =
    params.mode === "fly" || params.mode === "tour" || params.mode === "walk"
      ? params.mode
      : "orbit";

  return (
    <>
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis 3D World Explorer",
          url: `${SITE_URL}/world`,
          description:
            "Interactive 3D developer city where GitHub 2026 public commits build procedural skyscrapers.",
        })}
      />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "3D World Explorer", path: "/world" },
        ])}
      />
      {/* Semantic SSR summary for non-WebGL crawlers & screen readers */}
      <section className="sr-only" aria-label="3D Developer City Summary">
        <h1>Gitropolis 3D World Explorer — 2026 Developer Skyline</h1>
        <p>
          Interactive Three.js city displaying {world.stats.towerCount} developer
          towers across {world.stats.ringCount} concentric rings and four
          districts: {Object.values(DISTRICT_SPECS).map((d) => d.label).join(", ")}.
          Supports Orbit, Free-Flight Drone, and Autopilot Skyline Tour camera modes.
        </p>
      </section>
      <WorldExplorer
        initialDevelopers={developers}
        initialFocusUsername={params.focus}
        initialCameraMode={mode}
      />
    </>
  );
}
