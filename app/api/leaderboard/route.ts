import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getCommitCityRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    limit: request.nextUrl.searchParams.get("limit") ?? 100,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid leaderboard query" }, { status: 400 });
  }

  const developers = await getCommitCityRepository().listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers });
  const towers = world.towers
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .slice(0, parsed.data.limit);

  return NextResponse.json({ towers });
}
