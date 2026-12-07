import type { ContributionDay, DataQuality } from "@/types/developer";
import {
  fetchGitHubGraphQL,
  fetchGitHubJson,
  hasServerGitHubToken,
  type GitHubPublicRepo,
  type GitHubPublicUser,
  type GitHubRestCommit,
} from "./client";

interface GraphQLContributionResponse {
  user: {
    contributionsCollection: {
      totalCommitContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: Array<{
          contributionDays: Array<{
            date: string;
            contributionCount: number;
            contributionLevel: string;
          }>;
        }>;
      };
    };
  } | null;
}

interface GitHubCommitSearchResponse {
  total_count: number;
  incomplete_results: boolean;
}

export interface CommitCollectionSummary {
  publicCommits: number;
  dataQuality: DataQuality;
  primaryLanguage: string;
  topRepo: string;
  streakDays: number;
  calendar?: ContributionDay[];
  note: string;
}

const YEAR_START = "2026-01-01T00:00:00Z";
const YEAR_END = "2026-12-31T23:59:59Z";
/** Sanity ceiling: no single developer makes more public commits than this in a year. */
const MAX_PLAUSIBLE_YEARLY_COMMITS = 200_000;

export function computeLongestStreak(days: ContributionDay[]): number {
  let best = 0;
  let current = 0;
  for (const day of days) {
    if (day.count > 0 || day.level > 0) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return best;
}

/**
 * Parses GitHub's public `/users/{login}/contributions?from=...&to=...` HTML fragment
 * into total contributions and sorted daily ContributionDay cells.
 */
export function parsePublicContributionCalendarHtml(html: string): {
  totalContributions: number;
  days: ContributionDay[];
} | null {
  const headingMatch = html.match(
    /id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?/i
  );

  // Build map of component id -> count from tooltip elements
  const countById = new Map<string, number>();
  const tooltipRegex =
    /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  for (const match of html.matchAll(tooltipRegex)) {
    const id = match[1];
    const text = match[2].trim();
    const numMatch = text.match(/^(\d[\d,]*)\s+contribution/i);
    countById.set(id, numMatch ? Number(numMatch[1].replace(/,/g, "")) : 0);
  }

  const days: ContributionDay[] = [];
  const tdRegex =
    /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="([0-4])"[^>]*>/g;

  for (const match of html.matchAll(tdRegex)) {
    const date = match[1];
    const id = match[2];
    const level = Number(match[3]) as 0 | 1 | 2 | 3 | 4;
    const count = countById.get(id) ?? 0;
    days.push({ date, count, level });
  }

  if (days.length === 0 && !headingMatch) {
    return null;
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const summedDays = days.reduce((acc, d) => acc + d.count, 0);
  const totalContributions = headingMatch
    ? Number(headingMatch[1].replace(/,/g, ""))
    : summedDays;

  return { totalContributions, days };
}

async function fetchPublicContributionCalendar(
  login: string
): Promise<{ totalContributions: number; days: ContributionDay[] } | null> {
  try {
    const url = `https://github.com/users/${encodeURIComponent(
      login
    )}/contributions?from=2026-01-01&to=2026-12-31`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Gitropolis-App/1.0",
        Accept: "text/html",
      },
      next: { revalidate: 900 },
    });
    if (!res.ok) return null;
    const html = await res.text();
    return parsePublicContributionCalendarHtml(html);
  } catch {
    return null;
  }
}

function mapGraphQLLevel(level: string): 0 | 1 | 2 | 3 | 4 {
  switch (level) {
    case "FIRST_QUARTILE":
      return 1;
    case "SECOND_QUARTILE":
      return 2;
    case "THIRD_QUARTILE":
      return 3;
    case "FOURTH_QUARTILE":
      return 4;
    default:
      return 0;
  }
}

/**
 * Collects 2026 public contribution statistics for a GitHub user:
 * 1. If `GITHUB_TOKEN` is set on the server, queries GitHub GraphQL `contributionsCollection` (`verified`).
 * 2. Otherwise fetches GitHub's public 2026 contribution calendar (`estimated` because it aggregates
 *    public commits, PRs & issues without GraphQL commit-only isolation).
 * 3. Falls back to GitHub's Commit Search API or active repo scans if the calendar is unavailable.
 */
export async function collectPublicCommitsForYear(
  user: GitHubPublicUser
): Promise<CommitCollectionSummary> {
  const reposRes = await fetchGitHubJson<GitHubPublicRepo[]>(
    `https://api.github.com/users/${encodeURIComponent(
      user.login
    )}/repos?type=all&sort=pushed&per_page=30`
  );

  const allRepos = reposRes.data ?? [];
  const nonForkRepos = allRepos.filter((r) => !r.fork);
  const topRepo =
    nonForkRepos[0]?.full_name ??
    allRepos[0]?.full_name ??
    `${user.login}/repositories`;

  const languageCounts = new Map<string, number>();
  for (const repo of nonForkRepos) {
    if (repo.language) {
      languageCounts.set(
        repo.language,
        (languageCounts.get(repo.language) ?? 0) + 1
      );
    }
  }
  const primaryLanguage =
    Array.from(languageCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    "Polyglot";

  if (hasServerGitHubToken()) {
    const gql = await fetchGitHubGraphQL<GraphQLContributionResponse>(
      `query($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) {
          contributionsCollection(from: $from, to: $to) {
            totalCommitContributions
            restrictedContributionsCount
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                  contributionLevel
                }
              }
            }
          }
        }
      }`,
      { login: user.login, from: YEAR_START, to: YEAR_END }
    );

    const col = gql.data?.user?.contributionsCollection;
    if (col) {
      const calendar: ContributionDay[] =
        col.contributionCalendar.weeks.flatMap((w) =>
          w.contributionDays.map((d) => ({
            date: d.date,
            count: d.contributionCount,
            level: mapGraphQLLevel(d.contributionLevel),
          }))
        );
      return {
        publicCommits: col.totalCommitContributions,
        dataQuality: "verified",
        primaryLanguage,
        topRepo,
        streakDays: computeLongestStreak(calendar),
        calendar,
        note: "Verified 2026 public commit contributions.",
      };
    }

    console.error(
      `[Gitropolis][GitHub] GraphQL verification failed for @${user.login}; falling back to public contribution graph.`,
      gql.error ?? "Missing contributionsCollection in GraphQL response"
    );
  } else {
    console.warn(
      `[Gitropolis][GitHub] GITHUB_TOKEN is not set in server environment; using public contribution fallback for @${user.login}.`
    );
  }

  // Primary unauthenticated source: GitHub's public 2026 contribution calendar
  const publicCal = await fetchPublicContributionCalendar(user.login);
  if (publicCal) {
    return {
      publicCommits: publicCal.totalContributions,
      dataQuality: "estimated",
      primaryLanguage,
      topRepo,
      streakDays: computeLongestStreak(publicCal.days),
      calendar: publicCal.days,
      note: "2026 public GitHub contribution graph data.",
    };
  }

  console.warn(
    `[Gitropolis][GitHub] Public contribution calendar unavailable for @${user.login}; trying Commit Search API.`
  );

  // Secondary fallback: GitHub Commit Search API
  const searchQuery = encodeURIComponent(
    `author:${user.login} author-date:2026-01-01..2026-12-31 merge:false`
  );
  const searchRes = await fetchGitHubJson<GitHubCommitSearchResponse>(
    `https://api.github.com/search/commits?q=${searchQuery}&per_page=1`
  );

  // GitHub silently drops an `author:` filter it cannot resolve (renamed/deleted account)
  // and returns site-wide totals (hundreds of millions) flagged `incomplete_results`.
  // Never trust such a result.
  if (
    searchRes.data &&
    typeof searchRes.data.total_count === "number" &&
    !searchRes.data.incomplete_results &&
    searchRes.data.total_count <= MAX_PLAUSIBLE_YEARLY_COMMITS
  ) {
    return {
      publicCommits: searchRes.data.total_count,
      dataQuality: "estimated",
      primaryLanguage,
      topRepo,
      streakDays: Math.min(365, Math.max(1, Math.round(Math.sqrt(searchRes.data.total_count)))),
      note: "Public non-merge commits across default branches via GitHub Commit Search.",
    };
  }

  console.warn(
    `[Gitropolis][GitHub] Commit Search API failed for @${user.login} (${searchRes.error ?? searchRes.status}); scanning recent 2026 repos.`
  );

  // Tertiary fallback: inspect active 2026 repos
  const seenShas = new Set<string>();
  const active2026Repos = nonForkRepos
    .filter((r) => r.pushed_at >= "2026-01-01")
    .slice(0, 12);

  for (const repo of active2026Repos) {
    const commitsUrl = `https://api.github.com/repos/${repo.full_name}/commits?since=${YEAR_START}&until=${YEAR_END}&per_page=100`;
    const commitRes = await fetchGitHubJson<GitHubRestCommit[]>(commitsUrl);
    if (!commitRes.data) continue;

    for (const commit of commitRes.data) {
      if (commit.parents.length > 1) continue;
      if (commit.author?.id !== user.id) continue;
      seenShas.add(commit.sha);
    }
  }

  return {
    publicCommits: seenShas.size,
    dataQuality: "estimated",
    primaryLanguage,
    topRepo,
    streakDays: Math.min(365, Math.max(1, Math.round(Math.sqrt(seenShas.size)))),
    note: "Partial public REST repository scan.",
  };
}
