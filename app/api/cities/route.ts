import { NextResponse } from "next/server";
import { GLOBAL_CITY_CONFIG } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getCommitCityRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const developers = await getCommitCityRepository().listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers });

  return NextResponse.json({
    cities: [
      {
        ...GLOBAL_CITY_CONFIG,
        stats: world.stats,
      },
    ],
  });
}
