import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { default: handler } = await import(pathToFileURL(process.argv[2]).href);
const restricted = process.argv[3] === "restricted";
assert.equal(typeof handler, "function");
async function request(method = "GET") {
  const headers = {};
  let body;
  const response = {
    statusCode: 200,
    setHeader: (name, value) => { headers[name.toLowerCase()] = value; },
    end: (value) => { body = JSON.parse(value); },
  };
  await handler({ method }, response);
  assert.equal(headers["content-type"], "application/json");
  assert.equal(headers["x-content-type-options"], "nosniff");
  return { status: response.statusCode, headers, body };
}
delete process.env.GITHUB_TOKEN;
const missing = await request();
assert.equal(missing.status, 503);
assert.equal(missing.headers["cache-control"], "no-store");
assert.equal(typeof missing.body.error, "string");
const post = await request("POST");
assert.equal(post.status, 405);
assert.equal(post.headers.allow, "GET");

process.env.GITHUB_TOKEN = "fixture-token";
for (const status of [401, 502]) {
  globalThis.fetch = async () => new Response("UPSTREAM-SECRET", { status });
  const result = await request();
  assert.equal(result.status, 503);
  assert.equal(result.headers["cache-control"], "no-store");
  assert.equal(JSON.stringify(result.body).includes("UPSTREAM-SECRET"), false);
}
globalThis.fetch = async () => new Response(JSON.stringify({ errors: [{ message: "UPSTREAM-SECRET" }] }));
const graphqlFailure = await request();
assert.equal(graphqlFailure.status, 503);
assert.equal(JSON.stringify(graphqlFailure.body).includes("UPSTREAM-SECRET"), false);
globalThis.fetch = async () => { throw new Error("UPSTREAM-SECRET"); };
assert.equal((await request()).status, 503);

globalThis.fetch = async (_url, options) => {
  assert.equal(new Headers(options.headers).get("Authorization"), "Bearer fixture-token");
  assert.equal(JSON.parse(options.body).variables.login, "fnzh-i");
  return new Response(JSON.stringify({ data: { user: {
    contributionsCollection: {
      restrictedContributionsCount: restricted ? 1 : 0,
      hasAnyRestrictedContributions: restricted,
      contributionCalendar: { totalContributions: 0, weeks: [] },
    },
    repositories: { totalCount: 1, nodes: [
      { name: "public-project", url: "https://github.com/fnzh-i/public-project", pushedAt: "2026-12-01T00:00:00Z", isPrivate: false, primaryLanguage: { name: "TypeScript" } },
      { name: "PRIVATE-SECRET", url: "https://github.com/fnzh-i/PRIVATE-SECRET", pushedAt: null, isPrivate: true, primaryLanguage: null },
    ] },
  } } }));
};
const success = await request();
assert.equal(success.status, 200);
assert.equal(success.body.username, "fnzh-i");
if (restricted) {
  assert.equal(success.body.calendar, null);
  assert.equal(typeof success.body.calendarNotice, "string");
} else {
  assert.equal(success.body.calendar.totalContributions, 0);
}
assert.equal(success.body.publicRepositories, 1);
assert.equal(success.body.repositoriesAnalyzed, 1);
assert.deepEqual(success.body.languages, [{ name: "TypeScript", repositories: 1 }]);
assert.equal(JSON.stringify(success.body).includes("PRIVATE-SECRET"), false);
assert.match(success.headers["cache-control"], /s-maxage=1800/);
assert.equal(JSON.stringify(success.body).includes("fixture-token"), false);
