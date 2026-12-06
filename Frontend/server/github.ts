import type {
  ActivityData,
  ContributionDay,
} from "../src/app/services/github.ts";
const USERNAME = "fnzh-i";
const FRESH_MS = 30 * 60 * 1000;
const STALE_MS = 24 * 60 * 60 * 1000;
let cached: { scope: string; at: number; data: ActivityData } | undefined;
let inFlight: Promise<ActivityData> | undefined;
let activeScope = "";
let generation = 0;
export type ContributionVisibility = "public" | "public-profile";
export function visibilityMode(value: string | undefined): ContributionVisibility {
  return value === "public-profile" ? "public-profile" : "public";
}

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
  visibility: ContributionVisibility = "public",
  publicProfileVerified = false,
): ActivityData {
  const collection = user.contributionsCollection;
  const restricted =
    collection.restrictedContributionsCount !== 0 ||
    collection.hasAnyRestrictedContributions !== false;
  // GitHub calendar totals can include restricted activity. Never publish that data without consent.
  const blocked = restricted && !(visibility === "public-profile" && publicProfileVerified);
  const calendar = blocked
    ? null
    : {
        totalContributions: collection.contributionCalendar.weeks.flatMap(week => week.contributionDays)
          .filter(day => day.date >= from.slice(0, 10) && day.date <= to.slice(0, 10))
          .reduce((sum, day) => sum + day.contributionCount, 0),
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
    contributionVisibility: visibility,
    ...(blocked
      ? {
          calendarNotice:
            "The contribution calendar is unavailable because its public visibility could not be verified. Explore public activity on GitHub.",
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
async function fetchActivity(token: string, visibility: ContributionVisibility): Promise<ActivityData> {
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
  const verified = visibility === "public-profile"
    ? await verifyPublicCalendar(result.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(week => week.contributionDays), from, to)
    : false;
  return sanitizeActivity(result.data.user, from, to, now.toISOString(), visibility, verified);
}
export async function getGitHubActivity(
  token: string | undefined,
  configuredVisibility: string | undefined = undefined,
): Promise<{ status: number; body: ActivityData | { error: string } }> {
  const visibility = visibilityMode(configuredVisibility);
  if (activeScope !== visibility) {
    activeScope = visibility;
    generation++;
    cached = undefined;
    inFlight = undefined;
  }
  const requestGeneration = generation;
  if (!token)
    return {
      status: 503,
      body: {
        error:
          "Live GitHub activity is currently unavailable. View public activity on GitHub.",
      },
    };
  if (cached && cached.scope === visibility && Date.now() - cached.at < FRESH_MS)
    return { status: 200, body: cached.data };
  try {
    if (!inFlight)
      inFlight = fetchActivity(token, visibility)
        .then((data) => {
          if (generation === requestGeneration) cached = { scope: visibility, at: Date.now(), data };
          return data;
        })
        .finally(() => {
          if (generation === requestGeneration) inFlight = undefined;
        });
    return { status: 200, body: await inFlight };
  } catch {
    if (visibility === "public" && cached && cached.scope === visibility && Date.now() - cached.at < STALE_MS)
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

// GitHub's anonymous HTML is an independent public-scope proof, never an authenticated request.
// Fail closed if markup changes, a day is missing, or counts differ. No HTML is returned to clients.
export function parsePublicCalendar(html: string): Map<string, number> {
  const counts = new Map<string, number>();
  const tooltips = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/g)) {
    const id = /\bfor="([^"]+)"/.exec(match[1])?.[1];
    const count = /^(No|[\d,]+) contributions? on /.exec(match[2].trim())?.[1];
    if (id && count) tooltips.set(id, count === "No" ? 0 : Number(count.replaceAll(",", "")));
  }
  for (const match of html.matchAll(/<td\b([^>]*)>/g)) {
    const date = /\bdata-date="(\d{4}-\d{2}-\d{2})"/.exec(match[1])?.[1];
    const id = /\bid="([^"]+)"/.exec(match[1])?.[1];
    if (date && id && tooltips.has(id)) counts.set(date, tooltips.get(id)!);
  }
  return counts;
}
async function verifyPublicCalendar(days: ContributionDay[], from: string, to: string): Promise<boolean> {
  try {
    const years = new Set([from.slice(0, 4), to.slice(0, 4)]);
    const calendars = await Promise.all([...years].map(async year => {
      const response = await fetch(`https://github.com/users/${USERNAME}/contributions?from=${year}-01-01&to=${year}-12-31`, {
        signal: AbortSignal.timeout(8000),
        headers: { "Accept": "text/html", "Accept-Language": "en-US" },
        credentials: "omit",
      });
      if (!response.ok) throw new Error("Public calendar unavailable");
      return parsePublicCalendar(await response.text());
    }));
    const publicDays = new Map(calendars.flatMap(calendar => [...calendar]));
    const visible = days.filter(day => day.date >= from.slice(0, 10) && day.date <= to.slice(0, 10));
    return visible.length > 0 && visible.every(day => publicDays.get(day.date) === day.contributionCount);
  } catch { return false; }
}
