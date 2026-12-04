import { WorldExplorer } from "@/components/world/WorldExplorer";
import { getCityConfig } from "@/constants/cities";
import type { CameraMode } from "@/types/game";

interface WorldPageProps {
  searchParams: Promise<{ city?: string; focus?: string; mode?: string }>;
}

export default async function WorldPage({ searchParams }: WorldPageProps) {
  const params = await searchParams;
  const city = getCityConfig(params.city ?? "bengaluru");
  const mode: CameraMode =
    params.mode === "fly" || params.mode === "tour" ? params.mode : "orbit";

  return (
    <WorldExplorer
      initialCityId={city.id}
      initialFocusUsername={params.focus}
      initialCameraMode={mode}
    />
  );
}
