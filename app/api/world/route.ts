import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCityConfig } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";

const querySchema = z.object({
  city: z.string().trim().min(1).max(64).default("bengaluru"),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    city: request.nextUrl.searchParams.get("city") ?? "bengaluru",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid city query parameter" },
      { status: 400 }
    );
  }

  const city = getCityConfig(parsed.data.city);
  const world = generateCityWorld({ cityId: city.id });

  return NextResponse.json(world);
}
