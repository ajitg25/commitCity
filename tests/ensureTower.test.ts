import { beforeEach, describe, expect, it, vi } from "vitest";

const getDeveloperByUsername = vi.fn();
const upsertDeveloperAndAssignTower = vi.fn();
const lookupPublicGitHubDeveloper = vi.fn();

vi.mock("@/lib/db/repository", () => ({
  getGitropolisRepository: () => ({ getDeveloperByUsername, upsertDeveloperAndAssignTower }),
}));
vi.mock("@/lib/github/service", () => ({ lookupPublicGitHubDeveloper }));

const { ensureDeveloperTower } = await import("@/lib/github/ensureTower");

describe("ensureDeveloperTower (GitHub sign-in)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("does nothing when the developer already has a tower", async () => {
    getDeveloperByUsername.mockResolvedValue({ username: "ajitg25" });
    expect(await ensureDeveloperTower("ajitg25")).toBe(false);
    expect(lookupPublicGitHubDeveloper).not.toHaveBeenCalled();
    expect(upsertDeveloperAndAssignTower).not.toHaveBeenCalled();
  });

  it("builds a tower for a new GitHub user, same as a username search", async () => {
    getDeveloperByUsername.mockResolvedValue(null);
    const developer = { username: "newdev" };
    lookupPublicGitHubDeveloper.mockResolvedValue({ developer });
    expect(await ensureDeveloperTower("newdev")).toBe(true);
    expect(lookupPublicGitHubDeveloper).toHaveBeenCalledWith("newdev", "global");
    expect(upsertDeveloperAndAssignTower).toHaveBeenCalledWith(developer);
  });

  it("skips quietly when GitHub lookup fails", async () => {
    getDeveloperByUsername.mockResolvedValue(null);
    lookupPublicGitHubDeveloper.mockResolvedValue({ developer: null, error: "GitHub down" });
    expect(await ensureDeveloperTower("newdev")).toBe(false);
    expect(upsertDeveloperAndAssignTower).not.toHaveBeenCalled();
  });
});
