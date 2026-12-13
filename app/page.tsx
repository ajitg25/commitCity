import type { Metadata } from "next";
import { HomeLanding } from "@/components/home/HomeLanding";
import {
  JsonLd,
  createFaqSchema,
  createHowToSchema,
  createOrganizationSchema,
  createSoftwareAppSchema,
  createWebSiteSchema,
} from "@/components/seo/JsonLd";
import { getGitropolisRepository } from "@/lib/db/repository";
import { isProductHuntLaunchWeek } from "@/lib/launch/productHunt";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default async function HomePage() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  return (
    <>
      <JsonLd data={createWebSiteSchema()} />
      <JsonLd data={createOrganizationSchema()} />
      <JsonLd data={createSoftwareAppSchema()} />
      <JsonLd data={createFaqSchema()} />
      <JsonLd data={createHowToSchema()} />
      <HomeLanding
        initialDevelopers={developers}
        showLaunchBanner={isProductHuntLaunchWeek()}
      />
    </>
  );
}
