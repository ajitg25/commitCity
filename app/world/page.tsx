import { WorldExplorer } from "@/components/world/WorldExplorer";
import { getCommitCityRepository } from "@/lib/db/repository";
import type { CameraMode } from "@/types/game";

export const dynamic = "force-dynamic";

interface WorldPageProps {
  searchParams: Promise<{ focus?: string; mode?: string }>;
}

export default async function WorldPage({ searchParams }: WorldPageProps) {
  const params = await searchParams;
  const repo = getCommitCityRepository();
  const developers = await repo.listAllDevelopers();
  const mode: CameraMode =
    params.mode === "fly" || params.mode === "tour" ? params.mode : "orbit";

  return (
    <WorldExplorer
      initialDevelopers={developers}
      initialFocusUsername={params.focus}
      initialCameraMode={mode}
    />
  );
}
