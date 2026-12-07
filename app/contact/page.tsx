import type { Metadata } from "next";
import { ContactLanding } from "@/components/contact/ContactLanding";
import { getGitropolisRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Support · Gitropolis",
  description:
    "Report a bug, request a feature or collaborate on Gitropolis. Reach the builder on X or by email.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact & Support · Gitropolis",
    description:
      "Report a bug, request a feature or collaborate on Gitropolis.",
    url: "/contact",
  },
};

export default async function ContactPage() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  return <ContactLanding initialDevelopers={developers} />;
}
