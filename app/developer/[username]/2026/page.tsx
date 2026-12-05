import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeveloperProfileView } from "@/components/developer/DeveloperProfileView";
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

  return <DeveloperProfileView developer={developer} tower={tower} />;
}
