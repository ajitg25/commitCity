import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCityConfig } from "@/constants/cities";
import { getAllMockDevelopers } from "@/lib/data/mockDevelopers";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";
import { checkRateLimit } from "@/lib/validation/rateLimit";

const searchSchema = z.object({
  username: z.string().trim().min(1).max(40),
  city: z.string().trim().min(1).max(64).default("bengaluru"),
});

export async function GET(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rate = checkRateLimit(`gh-search:${clientIp}`, 25, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry in a minute." },
      { status: 429 }
    );
  }

  const parsed = searchSchema.safeParse({
    username: request.nextUrl.searchParams.get("username") ?? "",
    city: request.nextUrl.searchParams.get("city") ?? "bengaluru",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid GitHub username." },
      { status: 400 }
    );
  }

  const cleaned = parsed.data.username.replace(/^@/, "");
  const city = getCityConfig(parsed.data.city);

  // Check mock dataset first if exact match exists in that city
  const existing = getAllMockDevelopers().find(
    (d) =>
      d.username.toLowerCase() === cleaned.toLowerCase() &&
      d.cityId === city.id
  );
  if (existing) {
    return NextResponse.json({ developer: existing });
  }

  const result = await lookupPublicGitHubDeveloper(cleaned, city.id);
  if (!result.developer) {
    return NextResponse.json(
      { error: result.error ?? "Developer not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ developer: result.developer });
}
