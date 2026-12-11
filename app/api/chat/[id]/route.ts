import { NextResponse, type NextRequest } from "next/server";
import {
  ChatStoreError,
  deleteMessage,
  getMessage,
  getOrRefreshAuthor,
  isChatAdmin,
} from "@/lib/chat/store";
import { getSignedInUser } from "@/lib/supabase/auth";

/** DELETE /api/chat/<id> — the author, or a chat admin, can delete a message. */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  try {
    const user = await getSignedInUser();
    const author = user ? await getOrRefreshAuthor(user) : null;
    if (!author) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

    const message = await getMessage(id);
    if (!message) return NextResponse.json({ ok: true });

    const allowed =
      message.author_github_id === author.github_user_id ||
      isChatAdmin(author.github_username);
    if (!allowed) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

    await deleteMessage(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof ChatStoreError) {
      console.error("[Gitropolis][chat]", err.message);
      return NextResponse.json({ error: "Chat is temporarily unavailable." }, { status: 503 });
    }
    throw err;
  }
}
