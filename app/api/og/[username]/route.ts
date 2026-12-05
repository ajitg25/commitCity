import { NextRequest, NextResponse } from "next/server";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";
import { renderDeveloperShareCardImage } from "@/lib/og/renderTowerCard";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const decoded = decodeURIComponent(username).trim().replace(/^@/, "");
  const asAttachment = request.nextUrl.searchParams.get("download") === "1";

  const repo = getGitropolisRepository();
  let matchedDev = await repo.getDeveloperByUsername(decoded);

  if (!matchedDev) {
    const live = await lookupPublicGitHubDeveloper(decoded, "global");
    if (live.developer) {
      const saved = await repo.upsertDeveloperAndAssignTower(live.developer);
      matchedDev = saved.developer;
    } else if (!live.notFound) {
      return NextResponse.json({ error: live.error }, { status: 503 });
    }
  }

  if (!matchedDev) {
    return NextResponse.json({ error: "Developer not found" }, { status: 404 });
  }

  const allDevs = await repo.listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers: allDevs });
  const tower = world.towers.find(
    (t) => t.developer.username.toLowerCase() === matchedDev!.username.toLowerCase()
  );

  if (!tower) {
    return NextResponse.json({ error: "Tower not found" }, { status: 404 });
  }

  return renderDeveloperShareCardImage(tower, asAttachment);
}
