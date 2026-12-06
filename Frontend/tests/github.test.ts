import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  contributionStreaks,
  type ContributionDay,
} from "../src/app/services/github.ts";
import { getGitHubActivity, sanitizeActivity, parsePublicCalendar, visibilityMode, parsePublicDays, publicCalendar } from "../server/github.ts";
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

test("authenticated restricted counts are never a public-profile calendar source", () => {
  const source = structuredClone(user);
  source.contributionsCollection.restrictedContributionsCount = 2;
  source.contributionsCollection.hasAnyRestrictedContributions = true;
  for (const mode of ["public", "public-profile"] as const) {
    assert.equal(sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03", mode).calendar, null);
  }
  const result = sanitizeActivity(source, "2026-12-01", "2026-12-03", "2026-12-03", "public-profile");
  assert.equal(result.calendar, null);
  assert.equal(result.contributionVisibility, "public-profile");
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
});


test("public HTML parser handles entities, markup, whitespace and levels", () => {
 const html = '<table><tr><td data-level="1" id="a" data-date="2026-12-01"></td></tr></table><tool-tip for="a"> <b>1</b>&nbsp;contribution on December 1st.</tool-tip>';
 assert.equal(parsePublicDays(html)[0].contributionCount, 1);
 assert.equal(parsePublicDays(html)[0].contributionLevel, "FIRST_QUARTILE");
 assert.throws(()=>parsePublicDays(html+html), /duplicate/);
 assert.throws(()=>parsePublicDays('<html>blocked</html>'), /empty/);
 assert.equal(visibilityMode("invalid"), "public");
 assert.equal(visibilityMode(undefined), "public");
 assert.equal(parsePublicCalendar(html).get("2026-12-01"), 1);
 const leap = [day("2024-02-28",0),day("2024-02-29",1),day("2024-03-01",2)];
 assert.equal(publicCalendar(leap,"2024-02-28","2024-03-01").totalContributions,3);
 assert.throws(()=>publicCalendar(leap.slice(1),"2024-02-28","2024-03-01"), /missing/);
 assert.throws(()=>publicCalendar([...leap,leap[0]],"2024-02-28","2024-03-01"), /duplicate/);
});
test("anonymous calendar is independent of authenticated counts, source failures and caches", async () => {
 const originalFetch=globalThis.fetch, originalNow=Date.now;
 let now=originalNow(), calendarFail=false, repositoryFail=false, calendarRequests=0, repositoryRequests=0;
 Date.now=()=>now;
 const to=new Date().toISOString().slice(0,10), from=new Date(Date.parse(to)-364*86400000).toISOString().slice(0,10);
 const html=(year:string)=> {
  let cells="",tips="";
  for(let date=Date.parse(from);date<=Date.parse(to);date+=86400000){
   const iso=new Date(date).toISOString().slice(0,10);
   if(!iso.startsWith(year))continue;
   cells+=`<td data-date="${iso}" id="d${iso}" data-level="1"></td>`;
   tips+=`<tool-tip for="d${iso}">1 contribution on a day.</tool-tip>`;
  }
  return `<table><tr>${cells}</tr></table>${tips}`;
 };
 globalThis.fetch=async(url,options)=>{
  if(String(url).includes("api.github.com")){
   repositoryRequests++;
   assert.equal(JSON.parse(String(options?.body)).query.includes("contributionsCollection"),false);
   if(repositoryFail)return new Response("",{status:401});
   return new Response(JSON.stringify({data:{user}}));
  }
  calendarRequests++;
  assert.equal(new Headers(options?.headers).has("Authorization"),false);
  assert.equal(options?.credentials,"omit");
  if(calendarFail)return new Response("",{status:429});
  const year=new URL(String(url)).searchParams.get("from")!.slice(0,4);
  return new Response(html(year),{headers:{"content-type":"text/html"}});
 };
 try{
  const both=await Promise.all([getGitHubActivity("fixture","public-profile"),getGitHubActivity("fixture","public-profile")]);
  assert.equal(repositoryRequests,1);
  assert.ok("calendar" in both[0].body && both[0].body.calendar?.totalContributions===365);
  const requests=calendarRequests;
  await getGitHubActivity("fixture","public-profile"); assert.equal(calendarRequests,requests);
  now+=31*60000; calendarFail=true;
  const repoOnly=await getGitHubActivity("fixture","public-profile");
  assert.ok("calendar" in repoOnly.body && repoOnly.body.calendar===null);
  const rejectedRequests=calendarRequests;
  await getGitHubActivity("fixture","public-profile"); assert.equal(calendarRequests,rejectedRequests);
  now+=31000;calendarFail=false;
  assert.ok("calendar" in (await getGitHubActivity("fixture","public-profile")).body);
  now+=31*60000;repositoryFail=true;
  const calendarOnly=await getGitHubActivity("fixture","public-profile");
  assert.equal(calendarOnly.status,200);
  assert.ok("repositoriesAvailable" in calendarOnly.body && calendarOnly.body.repositoriesAvailable===false);
  await getGitHubActivity(undefined,"public");
  calendarFail=true;
  assert.equal((await getGitHubActivity("fixture","public-profile")).status,503);
 }finally{globalThis.fetch=originalFetch;Date.now=originalNow;}
});

test("captured anonymous GitHub markup remains parseable",()=>{
 const html=readFileSync(new URL("fixtures/github-public-calendar.html",import.meta.url),"utf8");
 assert.equal(parsePublicDays(html).length,3);
});

test("anonymous failures remain localized and classified without publishing raw details", async()=>{
 const original=globalThis.fetch;
 try {
  for(const failure of ["timeout","content-type","empty","duplicate"]){
   await getGitHubActivity(undefined,"public");
   globalThis.fetch=async(url)=>{
    if(String(url).includes("api.github.com"))return new Response(JSON.stringify({data:{user}}));
    if(failure==="timeout")throw new DOMException("SECRET", "TimeoutError");
    if(failure==="content-type")return new Response("SECRET",{headers:{"content-type":"application/json"}});
    const cell='<table><tr><td data-date="2026-12-01" data-level="1" id="x"></td></tr></table><tool-tip for="x">1 contribution on a day.</tool-tip>';
    return new Response(failure==="duplicate"?cell+cell:'<html>SECRET</html>',{headers:{"content-type":"text/html"}});
   };
   const result=await getGitHubActivity("fixture","public-profile");
   assert.equal(result.status,200);
   assert.ok("calendar" in result.body && result.body.calendar===null);
   assert.equal(JSON.stringify(result).includes("SECRET"),false);
  }
  const sample='<table><tr><td data-date="2026-01-01" id="a" data-level="4"></td><td data-date="2026-01-02" id="b" data-level="0"></td></tr></table><tool-tip for="a">1,234 contributions on a day.</tool-tip><tool-tip for="b">No contributions on a day.</tool-tip>';
  assert.deepEqual(parsePublicDays(sample).map(day=>day.contributionCount),[1234,0]);
 }finally{globalThis.fetch=original;}
});
