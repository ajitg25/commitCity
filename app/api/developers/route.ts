import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCityConfig } from "@/constants/cities";
import { getAllMockDevelopers, getMockDevelopersForCity } from "@/lib/data/mockDevelopers";

const querySchema = z.object({
  city: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(124),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    city: request.nextUrl.searchParams.get("city") ?? undefined,
    limit: request.nextUrl.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const developers = parsed.data.city
    ? getMockDevelopersForCity(getCityConfig(parsed.data.city).id, parsed.data.limit)
    : getAllMockDevelopers().slice(0, parsed.data.limit);

  return NextResponse.json({ developers, count: developers.length });
}
