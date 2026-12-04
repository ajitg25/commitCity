import { NextResponse } from "next/server";
import { CITIES } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";

export async function GET() {
  const summaries = CITIES.map((city) => {
    const world = generateCityWorld({ cityId: city.id });
    return {
      ...city,
      stats: world.stats,
    };
  });

  return NextResponse.json({ cities: summaries });
}
