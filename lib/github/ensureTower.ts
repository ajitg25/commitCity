import { getGitropolisRepository } from "@/lib/db/repository";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

/**
 * Makes sure a GitHub user has a tower in the city, exactly like searching their
 * username on the homepage does. Used when someone signs in with GitHub (to chat or
 * sign a guestbook) without ever having looked themselves up.
 * Returns true when a new tower was created.
 */
export async function ensureDeveloperTower(login: string): Promise<boolean> {
  const repo = getGitropolisRepository();
  if (await repo.getDeveloperByUsername(login)) return false;

  const result = await lookupPublicGitHubDeveloper(login, "global");
  if (!result.developer) {
    console.warn(
      `[Gitropolis][auth] Could not build a tower for @${login}: ${result.error ?? "unknown error"}`
    );
    return false;
  }
  await repo.upsertDeveloperAndAssignTower(result.developer);
  console.info(`[Gitropolis][auth] New tower for @${login} after GitHub sign-in.`);
  return true;
}
