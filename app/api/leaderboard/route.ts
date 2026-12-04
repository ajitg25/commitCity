import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CITIES } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";

const querySchema = z.object({
  city: z.string().trim().default("all"),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    city: request.nextUrl.searchParams.get("city") ?? "all",
    limit: request.nextUrl.searchParams.get("limit") ?? 50,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid leaderboard query" }, { status: 400 });
  }

  const worlds = CITIES.map((city) => generateCityWorld({ cityId: city.id }));
  const towers = worlds
    .flatMap((w) => w.towers)
    .filter((t) =>
      parsed.data.city === "all" ? true : t.developer.cityId === parsed.data.city
    )
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .slice(0, parsed.data.limit);

  return NextResponse.json({ towers });
}
