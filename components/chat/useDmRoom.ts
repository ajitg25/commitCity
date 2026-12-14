"use client";

/**
 * Direct-message room between two GitHub-signed-in users.
 * Thin wrapper around useChatRoom with the dm:<a>:<b> room name.
 */

import { dmRoom } from "@/lib/chat/rules";
import { useChatRoom } from "@/components/chat/useChatRoom";
import type { ChatMessage } from "@/lib/chat/rules";

export { timeAgo } from "@/lib/chat/rules";
export type { ChatMessage };

export function useDmRoom(myUsername: string, partnerUsername: string) {
  const room = dmRoom(myUsername, partnerUsername);
  return { room, ...useChatRoom(room) };
}
