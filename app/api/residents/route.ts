import { NextResponse } from "next/server";
import { listResidentAvatars } from "@/lib/residents/store";
import {
  ChatStoreError,
  getOrRefreshAuthor,
} from "@/lib/chat/store";
import { getResidentProfile } from "@/lib/residents/store";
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
    if (err instanceof ChatStoreError) {
      // Avatar reads must keep working even when the author lookup is down.
      console.error("[Gitropolis][residents]", err.message);
    } else {
      throw err;
    }
  }

  return NextResponse.json(
    { residents, viewer: viewerProfile ? { signedIn: viewerSignedIn, profile: viewerProfile } : { signedIn: viewerSignedIn, profile: null } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
