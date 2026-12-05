import type { Metadata } from "next";
import {
  JsonLd,
  createBreadcrumbSchema,
  createWebAppSchema,
} from "@/components/seo/JsonLd";
import { WorldExplorer } from "@/components/world/WorldExplorer";
import { getGitropolisRepository } from "@/lib/db/repository";
import { SITE_URL } from "@/lib/seo/site";
import type { CameraMode } from "@/types/game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "3D World Explorer",
  description:
    "Explore the 2026 Gitropolis 3D metropolis. Orbit, free-fly, or take an autopilot skyline tour through GitHub contributor towers.",
  alternates: {
    canonical: "/world",
  },
  openGraph: {
    title: "3D World Explorer · Gitropolis",
    description:
      "Fly through the 2026 procedural 3D GitHub skyline, search developers, and inspect persistent towers.",
    url: "/world",
  },
  twitter: {
    card: "summary_large_image",
    title: "3D World Explorer · Gitropolis",
    description:
      "Fly through the 2026 procedural 3D GitHub skyline and inspect developer towers.",
  },
};

interface WorldPageProps {
  searchParams: Promise<{ focus?: string; mode?: string }>;
}

export default async function WorldPage({ searchParams }: WorldPageProps) {
  const params = await searchParams;
  const repo = getGitropolisRepository();
  const developers = await repo.listAllDevelopers();
  const mode: CameraMode =
    params.mode === "fly" || params.mode === "tour" ? params.mode : "orbit";

  return (
    <>
      <JsonLd
        data={createWebAppSchema({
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
      <WorldExplorer
        initialDevelopers={developers}
        initialFocusUsername={params.focus}
        initialCameraMode={mode}
      />
    </>
  );
}
