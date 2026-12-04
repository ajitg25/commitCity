import { HomeLanding } from "@/components/home/HomeLanding";
import { getCommitCityRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const developers = await getCommitCityRepository().listAllDevelopers();
  return <HomeLanding initialDevelopers={developers} />;
}
