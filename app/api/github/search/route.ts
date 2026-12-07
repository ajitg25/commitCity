import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { fetchGitHubUserById, hasServerGitHubToken } from "@/lib/github/client";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";
import { checkRateLimit } from "@/lib/validation/rateLimit";

export const dynamic = "force-dynamic";

const searchSchema = z.object({
  username: z.string().trim().min(1).max(40),
  refresh: z.string().optional(),
});

const SYNC_TTL_MS = 1000 * 60 * 15;

export async function GET(request: NextRequest) {
  try {
    return await handleSearch(request);
  } catch (err) {
    console.error("[Gitropolis][API] GitHub search failed.", err);
    return NextResponse.json(
      { error: "The city is busy right now. Please try again in a moment." },
      { status: 503 }
    );
  }
}

async function handleSearch(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rate = checkRateLimit(`gh-search:${clientIp}`, 30, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry in a minute." },
      { status: 429 }
    );
  }

  const parsed = searchSchema.safeParse({
    username: request.nextUrl.searchParams.get("username") ?? "",
    refresh: request.nextUrl.searchParams.get("refresh") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid GitHub username." },
      { status: 400 }
    );
  }

  const cleaned = parsed.data.username.replace(/^@/, "");
  const forceRefresh = parsed.data.refresh === "1";
  const repo = getGitropolisRepository();
  const existing = await repo.getDeveloperByUsername(cleaned);

  // Return stored resident or fresh-enough synced GitHub profile without re-hitting GitHub,
  // unless GITHUB_TOKEN is now available to upgrade an earlier estimated record.
  if (existing && !forceRefresh) {
    const ageMs = Date.now() - Date.parse(existing.lastSyncedAt);
    const needsTokenUpgrade =
      existing.dataQuality === "estimated" &&
      hasServerGitHubToken() &&
      (existing.dataNote?.includes("GITHUB_TOKEN") || ageMs > 1000 * 60 * 2);

    if (!needsTokenUpgrade && (existing.dataQuality === "mock" || ageMs < SYNC_TTL_MS)) {
      const world = generateCityWorld({
        cityId: "global",
        developers: await repo.listAllDevelopers(),
      });
      const tower = world.towers.find(
        (t) => t.developer.username.toLowerCase() === existing.username.toLowerCase()
      );
      return NextResponse.json({ developer: existing, tower, persisted: true });
    }
  }

  let result = await lookupPublicGitHubDeveloper(cleaned, "global");

  // Guardrail: a stored login that GitHub says is gone is either renamed or deleted.
  // Resolve by the permanent numeric id, drop the stale row, and re-sync under the
  // current login (or just drop it if the account no longer exists).
  if (!result.developer && result.notFound && existing) {
    const byId = await fetchGitHubUserById(existing.githubUserId);
    if (byId.data) {
      await repo.deleteDeveloper(existing);
      result = await lookupPublicGitHubDeveloper(byId.data.login, "global");
    } else if (byId.status === 404) {
      await repo.deleteDeveloper(existing);
      return NextResponse.json(
        { error: `GitHub user "@${cleaned}" no longer exists and was removed.` },
        { status: 404 }
      );
    } else {
      return NextResponse.json({ error: "GitHub is temporarily unavailable." }, { status: 503 });
    }
  }

  if (!result.developer) {
    if (existing && !result.notFound) {
      return NextResponse.json({ developer: existing, persisted: true });
    }
    return NextResponse.json(
      { error: result.error ?? "Developer not found" },
      { status: result.notFound ? 404 : 503 }
    );
  }

  const saved = await repo.upsertDeveloperAndAssignTower(result.developer);
  return NextResponse.json({
    developer: saved.developer,
    tower: saved.tower,
    persisted: true,
  });
}
