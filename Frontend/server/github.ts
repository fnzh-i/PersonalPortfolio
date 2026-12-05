import type {
  ActivityData,
  ContributionDay,
} from "../src/app/services/github.ts";
const USERNAME = "fnzh-i";
const FRESH_MS = 30 * 60 * 1000;
const STALE_MS = 24 * 60 * 60 * 1000;
let cached: { at: number; data: ActivityData } | undefined;
let inFlight: Promise<ActivityData> | undefined;
export const query = `query PortfolioActivity($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      restrictedContributionsCount
      hasAnyRestrictedContributions
      contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } }
    }
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount nodes { name url pushedAt isPrivate primaryLanguage { name } }
    }
  }
}`;
type Repository = {
  name: string;
  url: string;
  pushedAt: string | null;
  isPrivate: boolean;
  primaryLanguage: { name: string } | null;
};
type GitHubUser = {
  contributionsCollection: {
    restrictedContributionsCount: number;
    hasAnyRestrictedContributions: boolean;
    contributionCalendar: {
      totalContributions: number;
      weeks: { contributionDays: ContributionDay[] }[];
    };
  };
  repositories: { totalCount: number; nodes: Repository[] };
};
export function sanitizeActivity(
  user: GitHubUser,
  from: string,
  to: string,
  fetchedAt: string,
): ActivityData {
  const collection = user.contributionsCollection;
  const restricted =
    collection.restrictedContributionsCount !== 0 ||
    collection.hasAnyRestrictedContributions !== false;
  // GitHub calendar totals can include restricted activity. Never publish that data without consent.
  const calendar = restricted
    ? null
    : {
        totalContributions: collection.contributionCalendar.totalContributions,
        weeks: collection.contributionCalendar.weeks.map((week) => ({
          contributionDays: week.contributionDays
            .filter(
              (day) =>
                day.date >= from.slice(0, 10) && day.date <= to.slice(0, 10),
            )
            .map((day) => ({
              date: day.date,
              weekday: day.weekday,
              contributionCount: day.contributionCount,
              contributionLevel: day.contributionLevel,
            })),
        })),
      };
  const repositories = user.repositories.nodes.filter(
    (repo) => !repo.isPrivate,
  );
  const languages = new Map<string, number>();
  for (const repo of repositories)
    if (repo.primaryLanguage)
      languages.set(
        repo.primaryLanguage.name,
        (languages.get(repo.primaryLanguage.name) ?? 0) + 1,
      );
  return {
    username: USERNAME,
    from: from.slice(0, 10),
    to: to.slice(0, 10),
    fetchedAt,
    stale: false,
    calendar,
    ...(restricted
      ? {
          calendarNotice:
            "The contribution calendar is unavailable because the source includes restricted activity. Explore public repositories on GitHub.",
        }
      : {}),
    publicRepositories: user.repositories.totalCount,
    repositoriesAnalyzed: repositories.length,
    languages: [...languages]
      .map(([name, count]) => ({ name, repositories: count }))
      .sort((a, b) => b.repositories - a.repositories),
    recentRepositories: repositories
      .filter((repo) => repo.pushedAt)
      .slice(0, 3)
      .map((repo) => ({
        name: repo.name,
        url: repo.url,
        pushedAt: repo.pushedAt!,
      })),
  };
}
async function fetchActivity(token: string): Promise<ActivityData> {
  const now = new Date();
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - 364);
  start.setUTCHours(0, 0, 0, 0);
  const from = start.toISOString(),
    to = now.toISOString();
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "FN.SH-Portfolio",
    },
    body: JSON.stringify({ query, variables: { login: USERNAME, from, to } }),
  });
  if (!response.ok) throw new Error("GitHub unavailable");
  const result = (await response.json()) as {
    data?: { user: GitHubUser | null };
    errors?: unknown[];
  };
  if (result.errors?.length || !result.data?.user)
    throw new Error("GitHub unavailable");
  return sanitizeActivity(result.data.user, from, to, now.toISOString());
}
export async function getGitHubActivity(
  token: string | undefined,
): Promise<{ status: number; body: ActivityData | { error: string } }> {
  if (!token)
    return {
      status: 503,
      body: {
        error:
          "Live GitHub activity is currently unavailable. View public activity on GitHub.",
      },
    };
  if (cached && Date.now() - cached.at < FRESH_MS)
    return { status: 200, body: cached.data };
  try {
    if (!inFlight)
      inFlight = fetchActivity(token)
        .then((data) => {
          cached = { at: Date.now(), data };
          return data;
        })
        .finally(() => {
          inFlight = undefined;
        });
    return { status: 200, body: await inFlight };
  } catch {
    if (cached && Date.now() - cached.at < STALE_MS)
      return { status: 200, body: { ...cached.data, stale: true } };
    return {
      status: 503,
      body: {
        error:
          "GitHub activity is temporarily unavailable. Please explore the public profile.",
      },
    };
  }
}
