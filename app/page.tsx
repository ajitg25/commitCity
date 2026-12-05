import type { Metadata } from "next";
import { HomeLanding } from "@/components/home/HomeLanding";
import {
  JsonLd,
  createFaqSchema,
  createHowToSchema,
  createWebAppSchema,
} from "@/components/seo/JsonLd";
import { getCommitCityRepository } from "@/lib/db/repository";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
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
  const developers = await getCommitCityRepository().listAllDevelopers();
  return (
    <>
      <JsonLd data={createWebAppSchema()} />
      <JsonLd data={createFaqSchema()} />
      <JsonLd data={createHowToSchema()} />
      <HomeLanding initialDevelopers={developers} />
    </>
  );
}
