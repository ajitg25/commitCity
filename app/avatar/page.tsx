import type { Metadata } from "next";
import { AvatarStudio } from "@/components/residents/AvatarStudio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Avatar · Gitropolis",
  description:
    "Signed-in GitHub residents design the avatar that hangs out next to their Gitropolis tower, set a status bubble, and share LinkedIn, X and portfolio links.",
  alternates: { canonical: "/avatar" },
  robots: { index: true, follow: true },
};

export default function AvatarPage() {
  return (
    <main className="min-h-screen bg-[#070d1a]">
      <h1 className="sr-only">Gitropolis avatar studio</h1>
      <AvatarStudio initialProfile={null} />
    </main>
  );
}
