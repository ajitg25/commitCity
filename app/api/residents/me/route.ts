import { NextResponse, type NextRequest } from "next/server";
import {
  MIN_ACCOUNT_AGE_FOR_LINKS_DAYS,
  accountAgeDays,
} from "@/lib/chat/rules";
import {
  ChatStoreError,
  getOrRefreshAuthor,
} from "@/lib/chat/store";
import {
  ResidentStoreError,
  getResidentProfile,
  saveResidentProfile,
} from "@/lib/residents/store";
import { sanitizeResidentInput } from "@/lib/residents/rules";
import { getSignedInUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Author fields the resident store needs, straight from the verified author row. */
function authorFields(author: Awaited<ReturnType<typeof getOrRefreshAuthor>>) {
  if (!author) return null;
  return {
    githubId: author.github_user_id,
    username: author.github_username,
    avatarUrl: author.avatar_url,
    isBanned: author.is_banned,
    row: {
      github_username: author.github_username,
      avatar_url: author.avatar_url,
      is_banned: author.is_banned,
    },
  };
}

/** GET /api/residents/me — the signed-in user's avatar (or their starter defaults). */
export async function GET() {
  try {
    const user = await getSignedInUser();
    if (!user) return fail(401, "Sign in with GitHub to get your avatar.");
    const author = await getOrRefreshAuthor(user);
    const fields = authorFields(author);
    if (!author || !fields) return fail(401, "Sign in with GitHub to get your avatar.");
    if (author.is_banned) return fail(403, "Your account can't have an avatar in Gitropolis.");
    const profile = await getResidentProfile(fields.githubId, fields.row);
    return NextResponse.json(
      {
        profile,
        viewer: {
          githubId: fields.githubId,
          username: fields.username,
          avatarUrl: fields.avatarUrl,
        },
        githubAccountCreatedAt: author.github_created_at,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof ResidentStoreError || err instanceof ChatStoreError) {
      console.error("[Gitropolis][residents]", err.message);
      return fail(503, "Avatars are temporarily unavailable.");
    }
    throw err;
  }
}

/** PUT /api/residents/me — save avatar look, status bubble and social links. */
export async function PUT(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  const sanitized = sanitizeResidentInput(payload);
  if (!sanitized.ok) return fail(400, sanitized.error);

  try {
    const user = await getSignedInUser();
    if (!user) return fail(401, "Sign in with GitHub to get your avatar.");
    const author = await getOrRefreshAuthor(user);
    const fields = authorFields(author);
    if (!author || !fields) return fail(401, "Sign in with GitHub to get your avatar.");
    if (author.is_banned) return fail(403, "Your account can't have an avatar in Gitropolis.");

    const patch = sanitized.patch;
    const settingLinks =
      patch.linkedinUrl !== undefined ||
      patch.xHandle !== undefined ||
      patch.portfolioUrl !== undefined;
    if (settingLinks) {
      const age = accountAgeDays(author.github_created_at);
      if (age === null || age < MIN_ACCOUNT_AGE_FOR_LINKS_DAYS) {
        return fail(
          403,
          "Social links need a GitHub account older than 6 months, like links in chat.",
        );
      }
    }

    const profile = await saveResidentProfile(fields.githubId, fields.row, patch);
    return NextResponse.json({ profile });
  } catch (err) {
    if (err instanceof ResidentStoreError || err instanceof ChatStoreError) {
      console.error("[Gitropolis][residents]", err.message);
      return fail(503, "Avatars are temporarily unavailable.");
    }
    throw err;
  }
}
