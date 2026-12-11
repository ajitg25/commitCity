import { NextResponse } from "next/server";
import { getGuestbookNoteCounts } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** GET /api/chat/counts: guestbook note count per tower owner (lowercase username). */
export async function GET() {
  const counts = await getGuestbookNoteCounts();
  return NextResponse.json(
    { counts },
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } },
  );
}
