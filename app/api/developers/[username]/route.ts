import { NextRequest, NextResponse } from "next/server";
import { getCityConfig } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getAllMockDevelopers } from "@/lib/data/mockDevelopers";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const cityParam = request.nextUrl.searchParams.get("city") ?? "bengaluru";
  const city = getCityConfig(cityParam);
  const normalized = decodeURIComponent(username).trim().replace(/^@/, "");

  const allMock = getAllMockDevelopers();
  const existing =
    allMock.find(
      (d) =>
        d.username.toLowerCase() === normalized.toLowerCase() &&
        d.cityId === city.id
    ) ??
    allMock.find((d) => d.username.toLowerCase() === normalized.toLowerCase());

  let developer = existing ?? null;
  if (!developer) {
    const live = await lookupPublicGitHubDeveloper(normalized, city.id);
    if (!live.developer) {
      return NextResponse.json(
        { error: live.error ?? "Developer not found" },
        { status: 404 }
      );
    }
    developer = live.developer;
  }

  const cityDevs = allMock.filter((d) => d.cityId === developer!.cityId);
  const existsInCity = cityDevs.some(
    (d) => d.username.toLowerCase() === developer!.username.toLowerCase()
  );
  const world = generateCityWorld({
    cityId: developer.cityId,
    developers: existsInCity ? cityDevs : [...cityDevs, developer],
  });

  const tower = world.towers.find(
    (t) => t.developer.username.toLowerCase() === developer!.username.toLowerCase()
  );

  return NextResponse.json({ developer, tower });
}
