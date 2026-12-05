import { NextRequest, NextResponse } from "next/server";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
  const normalized = decodeURIComponent(username).trim().replace(/^@/, "");

  const repo = getGitropolisRepository();
  let developer = await repo.getDeveloperByUsername(normalized);

  if (!developer || (forceRefresh && developer.dataQuality !== "mock")) {
    const live = await lookupPublicGitHubDeveloper(normalized, "global");
    if (!live.developer) {
      if (!developer) {
        return NextResponse.json(
          { error: live.error ?? "Developer not found" },
          { status: live.notFound ? 404 : 503 }
        );
      }
    } else {
      const saved = await repo.upsertDeveloperAndAssignTower(live.developer);
      return NextResponse.json({ developer: saved.developer, tower: saved.tower });
    }
  }

  const allDevs = await repo.listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers: allDevs });
  const tower = world.towers.find(
    (t) => t.developer.username.toLowerCase() === developer!.username.toLowerCase()
  );

  return NextResponse.json({ developer, tower });
}
