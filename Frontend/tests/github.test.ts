import test from "node:test";
import assert from "node:assert/strict";
import {
  contributionStreaks,
  type ContributionDay,
} from "../src/app/services/github.ts";
import { getGitHubActivity, sanitizeActivity, parsePublicCalendar, visibilityMode } from "../server/github.ts";
const day = (date: string, count: number): ContributionDay => ({
  date,
  contributionCount: count,
  contributionLevel: count ? "FIRST_QUARTILE" : "NONE",
  weekday: new Date(date).getUTCDay(),
});
const user = {
  contributionsCollection: {
    restrictedContributionsCount: 0,
    hasAnyRestrictedContributions: false,
    contributionCalendar: {
      totalContributions: 5,
      weeks: [
        { contributionDays: [day("2026-12-01", 2), day("2026-12-02", 3)] },
      ],
    },
  },
  repositories: {
    totalCount: 2,
    nodes: [
      {
        name: "public-project",
        url: "https://github.com/fnzh-i/public-project",
        pushedAt: "2026-12-02T00:00:00Z",
        isPrivate: false,
        primaryLanguage: { name: "TypeScript" },
      },
      {
        name: "SECRET-NAME",
        url: "https://github.com/fnzh-i/SECRET-NAME",
        pushedAt: "2026-12-02T00:00:00Z",
        isPrivate: true,
        primaryLanguage: { name: "PRIVATE-LANGUAGE" },
      },
    ],
  },
};
test("streaks allow today to be unfinished, break on zero and missing dates, and stay within the period", () => {
  assert.deepEqual(
    contributionStreaks(
      [day("2026-12-01", 1), day("2026-12-02", 2), day("2026-12-03", 0)],
      "2026-12-03",
    ),
    { current: 2, longest: 2 },
  );
  assert.deepEqual(
    contributionStreaks(
      [day("2026-12-01", 1), day("2026-12-03", 2)],
      "2026-12-03",
    ),
    { current: 1, longest: 1 },
  );
  assert.deepEqual(contributionStreaks([day("2026-12-01", 2)], "2026-12-04"), {
    current: 0,
    longest: 1,
  });
  assert.deepEqual(contributionStreaks([], "2026-12-04"), {
    current: 0,
    longest: 0,
  });
});
test("response explicitly whitelists public repository fields and filters dates", () => {
  const result = sanitizeActivity(
    user,
    "2026-12-02T00:00:00Z",
    "2026-12-03T00:00:00Z",
    "2026-12-03T00:00:00Z",
  );
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
  assert.equal(JSON.stringify(result).includes("PRIVATE-LANGUAGE"), false);
  assert.equal(result.calendar?.weeks[0].contributionDays.length, 1);
  assert.deepEqual(result.languages, [{ name: "TypeScript", repositories: 1 }]);
});
test("restricted or unverified contribution visibility never publishes calendar data", () => {
  for (const restricted of [true, undefined]) {
    const source = structuredClone(user);
    source.contributionsCollection.hasAnyRestrictedContributions =
      restricted as boolean;
    assert.equal(
      sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03")
        .calendar,
      null,
    );
  }
  const source = structuredClone(user);
  source.contributionsCollection.restrictedContributionsCount = 1;
  assert.equal(
    sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03").calendar,
    null,
  );
});
test("missing credentials, errors, deduplication, fresh cache, and bounded stale fallback", async () => {
  const originalFetch = globalThis.fetch,
    originalNow = Date.now;
  let requests = 0,
    now = originalNow();
  Date.now = () => now;
  try {
    assert.equal((await getGitHubActivity(undefined)).status, 503);
    globalThis.fetch = async () => new Response("{}", { status: 429 });
    assert.equal((await getGitHubActivity("test-token")).status, 503);
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ errors: [{ message: "TEST-SECRET" }] }), {
        status: 200,
      });
    const failure = await getGitHubActivity("test-token");
    assert.equal(failure.status, 503);
    assert.equal(JSON.stringify(failure).includes("TEST-SECRET"), false);
    globalThis.fetch = async (_url, options) => {
      requests++;
      assert.equal(
        new Headers(options?.headers).get("Authorization"),
        "Bearer test-token",
      );
      assert.equal(JSON.parse(String(options?.body)).variables.login, "fnzh-i");
      return new Response(JSON.stringify({ data: { user } }), { status: 200 });
    };
    const results = await Promise.all([
      getGitHubActivity("test-token"),
      getGitHubActivity("test-token"),
    ]);
    assert.equal(requests, 1);
    assert.equal(results[0].status, 200);
    assert.equal(results[1].status, 200);
    await getGitHubActivity("test-token");
    assert.equal(requests, 1);
    now += 31 * 60 * 1000;
    globalThis.fetch = async () => {
      throw new Error("network failed SECRET");
    };
    const stale = await getGitHubActivity("test-token");
    assert.equal(stale.status, 200);
    assert.equal("stale" in stale.body && stale.body.stale, true);
    now += 25 * 60 * 60 * 1000;
    const expired = await getGitHubActivity("test-token");
    assert.equal(expired.status, 503);
    assert.equal(JSON.stringify(expired).includes("SECRET"), false);
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
  }
});

test("public-profile counts require both opt-in and independent public verification", () => {
  const source = structuredClone(user);
  source.contributionsCollection.restrictedContributionsCount = 2;
  source.contributionsCollection.hasAnyRestrictedContributions = true;
  for (const mode of ["public", "public-profile"] as const) {
    assert.equal(sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03", mode, false).calendar, null);
  }
  const result = sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03", "public-profile", true);
  assert.equal(result.calendar?.totalContributions, 5);
  assert.equal(result.contributionVisibility, "public-profile");
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
});

test("public calendar parser requires matched tooltips and fails closed on missing markup", () => {
  const html = '<td data-date="2026-12-01" id="day-1"></td><tool-tip for="day-1">12 contributions on December 1st.</tool-tip>';
  assert.equal(parsePublicCalendar(html).get("2026-12-01"), 12);
  assert.equal(parsePublicCalendar('<td data-date="2026-12-01" id="day-1"></td>').size, 0);
  assert.equal(visibilityMode(undefined), "public");
  assert.equal(visibilityMode("invalid"), "public");
  assert.equal(visibilityMode("public-profile"), "public-profile");
});

test("visibility changes isolate caches and broader authenticated counts remain hidden", async () => {
  const original = globalThis.fetch;
  const source = structuredClone(user);
  source.contributionsCollection.restrictedContributionsCount = 2;
  source.contributionsCollection.hasAnyRestrictedContributions = true;
  let mismatch = false;
  globalThis.fetch = async (url, options) => {
    if (String(url).includes("api.github.com")) return new Response(JSON.stringify({ data: { user: source } }));
    assert.equal(new Headers(options?.headers).has("Authorization"), false);
    return new Response([1, 2].map((day, index) => `<td data-date="2026-12-0${day}" id="d${day}"></td><tool-tip for="d${day}">${mismatch ? 0 : index + 2} contributions on December ${day}.</tool-tip>`).join(""));
  };
  try {
    const shared = await getGitHubActivity("fixture", "public-profile");
    assert.equal(shared.status, 200);
    assert.ok("calendar" in shared.body && shared.body.calendar);
    const limited = await getGitHubActivity("fixture", "public");
    assert.ok("calendar" in limited.body && limited.body.calendar === null);
    mismatch = true;
    const broader = await getGitHubActivity("fixture", "public-profile");
    assert.ok("calendar" in broader.body && broader.body.calendar === null);
    assert.ok("publicRepositories" in broader.body && broader.body.publicRepositories === 2);
    await getGitHubActivity("fixture", "public");
    globalThis.fetch = async (url) => {
      if (String(url).includes("api.github.com")) return new Response(JSON.stringify({data: {user: source}}));
      throw new Error("Public comparison failed");
    };
    const unavailable = await getGitHubActivity("fixture", "public-profile");
    assert.ok("calendar" in unavailable.body && unavailable.body.calendar === null);
  } finally { globalThis.fetch = original; }
});
