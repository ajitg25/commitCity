import type { Metadata } from "next";
import { ContactLanding } from "@/components/contact/ContactLanding";
import { getGitropolisRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Report a bug, request a feature, or collaborate on Gitropolis. Reach out via the contact form, email, or X to share feedback on the 3D GitHub city.",
  alternates: { canonical: "/contact" },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "Contact & Support · Gitropolis",
    description:
      "Report a bug, request a feature, or collaborate on Gitropolis.",
    url: "/contact",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Contact & Support · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact & Support · Gitropolis",
    description:
      "Report a bug, request a feature, or collaborate on Gitropolis.",
    images: ["/opengraph-image"],
  },
};

export default async function ContactPage() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  return <ContactLanding initialDevelopers={developers} />;
}
