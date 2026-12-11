import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeveloperProfileView } from "@/components/developer/DeveloperProfileView";
import { towerRoom } from "@/lib/chat/rules";
import { listMessagesSafe } from "@/lib/chat/store";
import {
  buildDeveloperYearMetadata,
  resolveDeveloperProfile,
} from "@/lib/seo/developerProfile";

export const dynamic = "force-dynamic";

interface DeveloperYearPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: DeveloperYearPageProps): Promise<Metadata> {
  const { username } = await params;
  return buildDeveloperYearMetadata(username);
}

export default async function DeveloperYearPage({
  params,
}: DeveloperYearPageProps) {
  const { username } = await params;
  const { developer, tower } = await resolveDeveloperProfile(username);

  if (!developer || !tower) {
    notFound();
  }

  const guestbookMessages = await listMessagesSafe(towerRoom(developer.username));

  return (
    <DeveloperProfileView
      developer={developer}
      tower={tower}
      guestbookMessages={guestbookMessages}
    />
  );
}
