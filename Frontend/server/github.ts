import { parse, type DefaultTreeAdapterMap } from "parse5";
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
): ActivityData {
  const collection = user.contributionsCollection;
  const restricted =
    collection.restrictedContributionsCount !== 0 ||
    collection.hasAnyRestrictedContributions !== false;
  // GitHub calendar totals can include restricted activity. Never publish that data without consent.
  const blocked = restricted;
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
  return sanitizeActivity(result.data.user, from, to, now.toISOString(), visibility);
}
async function getLegacyActivity(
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


const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"] as const;
type HtmlNode = DefaultTreeAdapterMap["node"];
function textContent(node: HtmlNode): string {
  if ("value" in node) return node.value;
  return "childNodes" in node ? node.childNodes.map(textContent).join("") : "";
}
function validDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}
export function parsePublicDays(html: string): ContributionDay[] {
  const elements: DefaultTreeAdapterMap["element"][] = [];
  function visit(node: HtmlNode) {
    if ("tagName" in node) elements.push(node);
    if ("childNodes" in node) node.childNodes.forEach(visit);
  }
  visit(parse(html));
  const attr = (node: DefaultTreeAdapterMap["element"], name: string) => node.attrs.find(attribute => attribute.name === name)?.value;
  const tooltips = new Map<string, number>();
  for (const node of elements.filter(node => node.tagName === "tool-tip")) {
    const id = attr(node, "for");
    const match = /^(No|[0-9]+(?:,[0-9]{3})*) contributions? on /i.exec(textContent(node).replace(/\s+/g, " ").trim());
    if (!id || !match) continue;
    if (tooltips.has(id)) throw new Error("duplicate_tooltip");
    const count = match[1].toLowerCase() === "no" ? 0 : Number(match[1].replaceAll(",", ""));
    if (!Number.isSafeInteger(count)) throw new Error("invalid_count");
    tooltips.set(id, count);
  }
  const days = new Map<string, ContributionDay>();
  for (const node of elements) {
    const date = attr(node, "data-date");
    if (!date) continue;
    const id = attr(node, "id"), level = attr(node, "data-level");
    if (!validDate(date) || !id || !/^[0-4]$/.test(level ?? "") || !tooltips.has(id)) throw new Error("malformed_day");
    if (days.has(date)) throw new Error("duplicate_date");
    const count = tooltips.get(id)!;
    if ((count === 0) !== (level === "0")) throw new Error("invalid_level");
    days.set(date, { date, weekday: new Date(date).getUTCDay(), contributionCount: count, contributionLevel: LEVELS[Number(level)] });
  }
  if (!days.size) throw new Error("empty_calendar");
  return [...days.values()].sort((a,b) => a.date.localeCompare(b.date));
}
export function parsePublicCalendar(html: string): Map<string, number> {
  return new Map(parsePublicDays(html).map(day => [day.date, day.contributionCount]));
}
export function publicCalendar(days: ContributionDay[], from: string, to: string): NonNullable<ActivityData["calendar"]> {
  if (!validDate(from) || !validDate(to) || from > to) throw new Error("invalid_range");
  const selected = days.filter(day => day.date >= from && day.date <= to).sort((a,b) => a.date.localeCompare(b.date));
  const expected = (Date.parse(to)-Date.parse(from))/86400000+1;
  const missing = expected - new Set(selected.map(day => day.date)).size;
  if (missing > 0) { diagnostic("calendar", {error: "missing_dates", missing, from, to}); throw new Error("missing_dates"); }
  if (selected.length !== expected) throw new Error("duplicate_date");
  const weeks: { contributionDays: ContributionDay[] }[] = [];
  let totalContributions = 0;
  for (const [index, day] of selected.entries()) {
    if (day.date !== new Date(Date.parse(from)+index*86400000).toISOString().slice(0,10)) throw new Error("date_range_mismatch");
    if (!Number.isSafeInteger(day.contributionCount) || day.contributionCount < 0 || day.weekday !== new Date(day.date).getUTCDay() || !LEVELS.includes(day.contributionLevel)) throw new Error("invalid_day");
    if (!weeks.length || day.weekday === 0) weeks.push({contributionDays: []});
    weeks[weeks.length-1].contributionDays.push(day);
    totalContributions += day.contributionCount;
  }
  if (!Number.isSafeInteger(totalContributions)) throw new Error("invalid_total");
  return {weeks, totalContributions};
}
function diagnostic(source: string, metadata: Record<string, string | number | boolean>) {
  console.info("[github-activity]", JSON.stringify({source, ...metadata}));
}
function classification(error: unknown): string {
  const allowed = ["duplicate_tooltip", "invalid_count", "malformed_day", "duplicate_date", "invalid_level", "empty_calendar", "missing_dates", "date_range_mismatch", "invalid_day", "invalid_total", "invalid_range", "unexpected_content_type", "rate_limited", "upstream_status", "invalid_repositories"];
  if (error instanceof Error && allowed.includes(error.message)) return error.message;
  if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) return "timeout";
  return "request_failure";
}
type SourceEntry = { at?: number; until: number; value?: unknown; pending?: Promise<unknown> };
const sources = new Map<string, SourceEntry>();
let sourcePolicy = "";
async function source<T>(key: string, load: () => Promise<T>): Promise<T | undefined> {
  const old = sources.get(key);
  if (old?.pending) { diagnostic(key, {cache: "in_flight"}); return old.pending as Promise<T | undefined>; }
  if (old && Date.now() < old.until) { diagnostic(key, {cache: old.value === undefined ? "negative_hit" : "hit"}); return old.value as T | undefined; }
  diagnostic(key, {cache: "miss"});
  const entry: SourceEntry = {until: 0};
  sources.set(key, entry);
  entry.pending = load().then(value => {entry.value = value; entry.at = Date.now(); entry.until = Date.now()+FRESH_MS; return value;}).catch(error => {
    diagnostic(key, {error: classification(error)});
    entry.until = Date.now()+30000;
    return undefined;
  }).finally(() => {entry.pending = undefined;});
  return entry.pending as Promise<T | undefined>;
}
async function fetchPublicCalendar(from: string, to: string) {
  const years = [...new Set([from.slice(0,4), to.slice(0,4)])];
  const parts = await Promise.all(years.map(async year => {
    const started = Date.now();
    const response = await fetch(`https://github.com/users/${USERNAME}/contributions?from=${year}-01-01&to=${year}-12-31`, {
      signal: AbortSignal.timeout(8000), credentials: "omit", redirect: "error",
      headers: {Accept: "text/html", "Accept-Language": "en-US"},
    });
    diagnostic("calendar_request", {status: response.status, durationMs: Date.now()-started, from: `${year}-01-01`, to: `${year}-12-31`});
    if (!response.ok) throw new Error([403,429].includes(response.status) ? "rate_limited" : "upstream_status");
    if (!response.headers.get("content-type")?.includes("text/html")) throw new Error("unexpected_content_type");
    const html = await response.text();
    if (html.length > 3000000) throw new Error("malformed_day");
    const days = parsePublicDays(html).filter(day => day.date.startsWith(year));
    diagnostic("calendar_parse", {days: days.length, valid: true});
    return days;
  }));
  return publicCalendar(parts.flat(), from, to);
}
async function fetchRepositories(token: string): Promise<Pick<ActivityData, "publicRepositories" | "repositoriesAnalyzed" | "languages" | "recentRepositories">> {
  const repositoryQuery = query.replace(/, \$from: DateTime!, \$to: DateTime!/, "").replace(/ {4}contributionsCollection[\s\S]*? {4}repositories/, "    repositories");
  const response = await fetch("https://api.github.com/graphql", {method: "POST", signal: AbortSignal.timeout(8000), headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "FN.SH-Portfolio"}, body: JSON.stringify({query: repositoryQuery, variables: {login: USERNAME}})});
  diagnostic("repositories_request", {status: response.status});
  if (!response.ok) throw new Error([403,429].includes(response.status) ? "rate_limited" : "upstream_status");
  const result = await response.json() as {errors?: unknown[]; data?: {user?: {repositories?: GitHubUser["repositories"]}}};
  const repositories = result.data?.user?.repositories;
  if (result.errors?.length || !repositories || !Number.isSafeInteger(repositories.totalCount) || repositories.totalCount < 0 || !Array.isArray(repositories.nodes)) throw new Error("invalid_repositories");
  const safe = repositories.nodes.filter((repo: Repository) => repo && repo.isPrivate === false);
  if (safe.some((repo: Repository) => typeof repo.name !== "string" || typeof repo.url !== "string" || !repo.url.startsWith(`https://github.com/${USERNAME}/`) || (repo.pushedAt !== null && !Number.isFinite(Date.parse(repo.pushedAt))) || (repo.primaryLanguage !== null && typeof repo.primaryLanguage?.name !== "string"))) throw new Error("invalid_repositories");
  const languages = new Map<string,number>();
  for (const repo of safe) if (repo.primaryLanguage) languages.set(repo.primaryLanguage.name, (languages.get(repo.primaryLanguage.name) ?? 0)+1);
  return {publicRepositories: repositories.totalCount, repositoriesAnalyzed: safe.length, languages: [...languages].map(([name,repositories])=>({name,repositories})).sort((a,b)=>b.repositories-a.repositories), recentRepositories: safe.filter((repo: Repository)=>repo.pushedAt).slice(0,3).map((repo: Repository)=>({name:repo.name,url:repo.url,pushedAt:repo.pushedAt!}))};
}
export async function getGitHubActivity(token: string | undefined, configuredVisibility?: string): Promise<{status: number; body: ActivityData | {error: string}}> {
  const visibility = visibilityMode(configuredVisibility);
  diagnostic("request", {visibility, configurationValid: configuredVisibility === undefined || ["public", "public-profile"].includes(configuredVisibility)});
  if (sourcePolicy !== visibility) {sources.clear(); sourcePolicy = visibility;}
  if (visibility === "public") return getLegacyActivity(token, visibility);
  const to = new Date().toISOString().slice(0,10);
  const from = new Date(Date.parse(to)-364*86400000).toISOString().slice(0,10);
  const [calendar, repositories] = await Promise.all([
    source(`calendar:${visibility}:${from}:${to}`, () => fetchPublicCalendar(from,to)),
    token ? source("repositories:public-profile", () => fetchRepositories(token)) : undefined,
  ]);
  if (!calendar && !repositories) return {status:503, body:{error:"GitHub activity is temporarily unavailable. Please explore the public profile."}};
  const updated = [...sources.values()].filter(entry => entry.value !== undefined).map(entry => entry.at!);
  return {status:200, body: {
    username: USERNAME, from, to, fetchedAt: new Date(Math.min(...updated)).toISOString(), stale:false, contributionVisibility:visibility,
    calendar:calendar ?? null,
    ...(calendar ? {} : {calendarNotice:"Public contribution history is temporarily unavailable. Explore public activity on GitHub."}),
    ...(repositories ?? {publicRepositories:0,repositoriesAnalyzed:0,languages:[],recentRepositories:[]}),
    repositoriesAvailable: Boolean(repositories),
  }};
}
