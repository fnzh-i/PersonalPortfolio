import test from "node:test";
import assert from "node:assert/strict";
import {
  contributionStreaks,
  type ContributionDay,
} from "../src/app/services/github.ts";
import { getGitHubActivity, sanitizeActivity } from "../server/github.ts";
import handler from "../api/github.ts";
import type { IncomingMessage, ServerResponse } from "node:http";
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
test("Vercel endpoint enforces GET, returns JSON and never caches errors", async () => {
  const headers: Record<string, string> = {};
  let body = "";
  const response = {
    statusCode: 200,
    setHeader: (key: string, value: string) => {
      headers[key] = value;
    },
    end: (value: string) => {
      body = value;
    },
  };
  await handler(
    { method: "POST" } as IncomingMessage,
    response as unknown as ServerResponse,
  );
  assert.equal(response.statusCode, 405);
  assert.equal(headers.Allow, "GET");
  assert.equal(JSON.parse(body).error, "Method not allowed");
  const old = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;
  try {
    await handler(
      { method: "GET" } as IncomingMessage,
      response as unknown as ServerResponse,
    );
    assert.equal(response.statusCode, 503);
    assert.equal(headers["Cache-Control"], "no-store");
    assert.equal(headers["Content-Type"], "application/json");
  } finally {
    if (old !== undefined) process.env.GITHUB_TOKEN = old;
  }
});
