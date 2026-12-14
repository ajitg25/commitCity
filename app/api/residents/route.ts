import { NextResponse } from "next/server";
import { getOrRefreshAuthor, ChatStoreError } from "@/lib/chat/store";
import {
  ResidentStoreError,
  getResidentProfile,
  listResidentAvatars,
} from "@/lib/residents/store";
import { getSignedInUser } from "@/lib/supabase/auth";
import type { ResidentProfile } from "@/types/resident";

export const dynamic = "force-dynamic";

/** GET /api/residents — public avatar roster for the 3D city, plus the viewer. */
export async function GET() {
  const residents = await listResidentAvatars();

  let viewerProfile: ResidentProfile | null = null;
  let viewerSignedIn = false;
  try {
    const user = await getSignedInUser();
    if (user) {
      const author = await getOrRefreshAuthor(user);
      if (author) {
        viewerSignedIn = true;
        viewerProfile = await getResidentProfile(author.github_user_id, {
          github_username: author.github_username,
          avatar_url: author.avatar_url,
          is_banned: author.is_banned,
        });
      }
    }
  } catch (err) {
    // Avatar reads keep working even when the roster/author lookup is down or
    // the resident table has not been migrated yet.
    if (err instanceof ChatStoreError || err instanceof ResidentStoreError) {
      console.error("[Gitropolis][residents]", err.message);
    } else {
      throw err;
    }
  }

  return NextResponse.json(
    {
      residents,
      viewer: viewerSignedIn || viewerProfile
        ? { signedIn: viewerSignedIn, profile: viewerProfile }
        : { signedIn: false, profile: null },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
