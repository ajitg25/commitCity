import { HomeLanding } from "@/components/home/HomeLanding";
import { getCommitCityRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const developers = getCommitCityRepository().listAllDevelopers();
  return <HomeLanding initialDevelopers={developers} />;
}
