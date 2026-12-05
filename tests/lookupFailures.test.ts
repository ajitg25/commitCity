import { afterEach, describe, expect, it, vi } from "vitest";
import { GitropolisRepository } from "@/lib/db/repository";
import { TemporarilyUnavailableError } from "@/lib/errors";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

const respond = (status: number) => vi.fn(async () => new Response("{}", { status }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("temporary failures are not reported as missing developers", () => {
  it("marks only a GitHub 404 as not found", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", respond(404));
    expect((await lookupPublicGitHubDeveloper("nobody-here")).notFound).toBe(true);

    for (const status of [403, 429, 502]) {
      vi.stubGlobal("fetch", respond(status));
      const result = await lookupPublicGitHubDeveloper(`busy-user-${status}`);
      expect(result.developer).toBeNull();
      expect(result.notFound).toBeFalsy();
    }
  });

  it("throws instead of serving sample residents when Supabase fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
    const fetchMock = respond(500);
    vi.stubGlobal("fetch", fetchMock);

    const repo = new GitropolisRepository();
    await expect(repo.getDeveloperByUsername("torvalds")).rejects.toThrow(TemporarilyUnavailableError);
    await expect(repo.listAllDevelopers()).rejects.toThrow(TemporarilyUnavailableError);
    expect(fetchMock).toHaveBeenCalledTimes(4); // one retry each
  });
});
