/**
 * Server-side GitHub REST & GraphQL API client.
 * Credentials are read strictly from server environment variables (`GITHUB_TOKEN`).
 */

export interface GitHubPublicUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  location: string | null;
  public_repos: number;
  created_at?: string;
}

export interface GitHubPublicRepo {
  name: string;
  full_name: string;
  fork: boolean;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  default_branch: string;
}

export interface GitHubRestCommit {
  sha: string;
  author: { id: number; login: string } | null;
  parents: Array<{ sha: string }>;
}

function getGitHubToken(): string | undefined {
  const token = process.env.GITHUB_TOKEN?.trim();
  return token ? token : undefined;
}

function getHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Gitropolis-App/1.0",
  };
  const token = getGitHubToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/** Resolves a GitHub account by its permanent numeric id (survives renames). */
export async function fetchGitHubUserById(id: number) {
  return fetchGitHubJson<GitHubPublicUser>(`https://api.github.com/user/${id}`);
}

export function hasServerGitHubToken(): boolean {
  return Boolean(getGitHubToken());
}

export async function fetchGitHubJson<T>(url: string): Promise<{
  data: T | null;
  status: number;
  error?: string;
}> {
  try {
    const res = await fetch(url, {
      headers: getHeaders(),
      next: { revalidate: 900 },
    });

    if (!res.ok) {
      return {
        data: null,
        status: res.status,
        error: `GitHub API returned ${res.status}`,
      };
    }

    const data = (await res.json()) as T;
    return { data, status: res.status };
  } catch (err) {
    return {
      data: null,
      status: 503,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchGitHubGraphQL<T>(
  query: string,
  variables: Record<string, unknown>
): Promise<{ data: T | null; error?: string }> {
  const token = getGitHubToken();
  if (!token) {
    return { data: null, error: "Server GITHUB_TOKEN not configured" };
  }

  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        ...getHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });

    if (!res.ok) {
      return { data: null, error: `GitHub GraphQL returned ${res.status}` };
    }

    const payload = (await res.json()) as {
      data?: T;
      errors?: Array<{ message: string }>;
    };

    if (payload.errors?.length) {
      return { data: null, error: payload.errors[0].message };
    }

    return { data: payload.data ?? null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "GraphQL network error",
    };
  }
}
