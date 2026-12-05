import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGitropolisRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(1000).default(250),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    limit: request.nextUrl.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const developers = (await getGitropolisRepository().listAllDevelopers()).slice(
    0,
    parsed.data.limit
  );

  return NextResponse.json({ developers, count: developers.length });
}
