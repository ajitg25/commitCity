import { NextResponse, type NextRequest } from "next/server";
import {
  MAX_MESSAGE_LENGTH,
  MIN_ACCOUNT_AGE_FOR_LINKS_DAYS,
  MIN_GITHUB_ACCOUNT_AGE_DAYS,
  accountAgeDays,
  cleanMessageBody,
  containsLink,
  parseRoom,
} from "@/lib/chat/rules";
import {
  ChatStoreError,
  checkRateLimit,
  getOrRefreshAuthor,
  hasPostedInRoom,
  insertMessage,
  listMessages,
} from "@/lib/chat/store";
import { getGitropolisRepository } from "@/lib/db/repository";
import { getSignedInUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** GET /api/chat?room=global&before=<id> — public message list plus who is viewing. */
export async function GET(request: NextRequest) {
  const room = request.nextUrl.searchParams.get("room") ?? "";
  if (!parseRoom(room)) return fail(400, "Unknown chat room.");
  const before = Number(request.nextUrl.searchParams.get("before"));

  try {
    const [messages, user] = await Promise.all([
      listMessages(room, Number.isSafeInteger(before) && before > 0 ? before : undefined),
      getSignedInUser(),
    ]);
    const author = user ? await getOrRefreshAuthor(user) : null;
    return NextResponse.json(
      {
        messages,
        viewer: author
          ? {
              githubId: author.github_user_id,
              username: author.github_username,
              avatarUrl: author.avatar_url,
              isBanned: author.is_banned,
            }
          : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof ChatStoreError) {
      console.error("[Gitropolis][chat]", err.message);
      return fail(503, "Chat is temporarily unavailable.");
    }
    throw err;
  }
}

/** POST /api/chat { room, body } — GitHub-signed-in users only. */
export async function POST(request: NextRequest) {
  let payload: { room?: unknown; body?: unknown };
  try {
    payload = await request.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  const room = typeof payload.room === "string" ? payload.room : "";
  const parsedRoom = parseRoom(room);
  if (!parsedRoom) return fail(400, "Unknown chat room.");

  const body = cleanMessageBody(payload.body);
  if (!body) return fail(400, "Message is empty.");
  if (body.length > MAX_MESSAGE_LENGTH) {
    return fail(400, `Messages can be at most ${MAX_MESSAGE_LENGTH} characters.`);
  }

  try {
    const user = await getSignedInUser();
    if (!user) return fail(401, "Sign in with GitHub to post.");
    const author = await getOrRefreshAuthor(user);
    if (!author) return fail(401, "Sign in with GitHub to post.");
    if (author.is_banned) return fail(403, "Your account can't post in Gitropolis chat.");

    const age = accountAgeDays(author.github_created_at);
    if (age !== null && age < MIN_GITHUB_ACCOUNT_AGE_DAYS) {
      return fail(
        403,
        `GitHub accounts need to be at least ${MIN_GITHUB_ACCOUNT_AGE_DAYS} days old to post. This keeps spam bots out.`
      );
    }
    if (containsLink(body) && (age === null || age < MIN_ACCOUNT_AGE_FOR_LINKS_DAYS)) {
      return fail(403, "Links are only allowed from GitHub accounts older than 6 months.");
    }

    if (parsedRoom.kind === "tower") {
      const owner = await getGitropolisRepository().getDeveloperByUsername(parsedRoom.username);
      if (!owner) return fail(404, "That tower doesn't exist.");
      if (await hasPostedInRoom(author.github_user_id, room)) {
        return fail(409, "You've already signed this guestbook. One note per tower.");
      }
    }

    // DM rooms: check the sender is one of the two participants.
    if (parsedRoom.kind === "dm") {
      const me = author.github_username.toLowerCase();
      if (me !== parsedRoom.userA && me !== parsedRoom.userB) {
        return fail(403, "You can only send messages in your own DM rooms.");
      }
    }

    const limited = await checkRateLimit(author.github_user_id);
    if (limited) return fail(429, limited);

    const message = await insertMessage(author, room, body);
    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    if (err instanceof ChatStoreError) {
      console.error("[Gitropolis][chat]", err.message);
      return fail(503, "Chat is temporarily unavailable.");
    }
    throw err;
  }
}
