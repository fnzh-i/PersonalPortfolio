import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { PROJECTS_DATA } from "../src/app/components/data/projectsData.ts";
import { projectPosition, resistDrag, swipeDirection, swipeThreshold, wrapProjectIndex } from "../src/app/components/data/projectDeck.ts";

test("featured project order, archive membership, and public actions match the portfolio", async () => {
  assert.deepEqual(PROJECTS_DATA.filter((p) => p.featured).map((p) => p.id), ["notchako", "notako", "fnz-swarm", "tbp-ph"]);
  assert.ok(PROJECTS_DATA.some((p) => p.id === "dolphub" && !p.featured));
  assert.equal(new Set(PROJECTS_DATA.map((p) => p.id)).size, PROJECTS_DATA.length);
  assert.ok(PROJECTS_DATA.some((p) => p.id === "redrum" && !p.featured));
  assert.ok(PROJECTS_DATA.some((p) => p.id === "huling-piraso" && !p.featured && !p.repoUrl));
  assert.ok(!PROJECTS_DATA.some((p) => p.id === "website-scraper"));
  for (const project of PROJECTS_DATA) {
    for (const path of [project.imageUrl, project.imageUrl.replace(".png", "-640.webp"), project.imageUrl.replace(".png", "-960.webp"), project.imageUrl.replace(".png", ".webp"), project.iconUrl, project.backgroundUrl, ...(project.screenshots ?? []).flatMap(shot => [shot.src, shot.srcSmall])].filter(Boolean)) {
      await access(new URL(`../public${path}`, import.meta.url));
    }
    for (const link of [project.liveUrl, project.repoUrl, project.appStoreUrl, project.releaseUrl, project.documentationUrl, ...(project.relatedLinks ?? []).map(link=>link.href)].filter(Boolean)) assert.ok(link?.startsWith("https://"));
  }
});
test("every project has one active cover and one cover on each side, including wraparound", () => {
  for (let active = 0; active < 3; active++) {
    assert.deepEqual([0, 1, 2].map((index) => projectPosition(index, active, 3)).sort(), ["active", "next", "previous"]);
    assert.equal(projectPosition(active, active, 3), "active");
    assert.equal(projectPosition(wrapProjectIndex(active - 1, 3), active, 3), "previous");
  }
  for (let active = 0; active < 4; active++) {
    assert.deepEqual([0,1,2,3].map(index => projectPosition(index, active, 4)).sort(), ["active","next","offstage","previous"]);
    assert.equal(projectPosition(wrapProjectIndex(active + 2, 4), active, 4), "offstage");
  }
  assert.equal(wrapProjectIndex(-1, 3), 2);
  assert.equal(wrapProjectIndex(6, 3), 0);
});
test("only intentional horizontal gestures navigate; short and vertical movement stay on the current project", () => {
  assert.equal(swipeDirection(-80, 10), 1);
  assert.equal(swipeDirection(80, -10), -1);
  assert.equal(swipeDirection(20, 0), 0);
  assert.equal(swipeDirection(70, 80), 0);
  assert.equal(swipeDirection(0, 180), 0);
});

test("swipes adapt to width, deliberate flicks, and progressive resistance", () => {
  assert.equal(swipeThreshold(200), 48);
  assert.equal(swipeThreshold(400), 72);
  assert.equal(swipeThreshold(900), 100);
  assert.equal(swipeDirection(-60, 0, 900), 0);
  assert.equal(swipeDirection(-100, 0, 900), 1);
  assert.equal(swipeDirection(30, 0, 900, .6), -1);
  assert.equal(swipeDirection(8, 0, 900, 2), 0);
  assert.equal(swipeDirection(30, 0, 900, -.6), 0);
  assert.equal(swipeDirection(30, 40, 900, .6), 0);
  assert.equal(resistDrag(30, 400), 30);
  assert.ok(resistDrag(1000, 400) < 144);
  assert.equal(resistDrag(-1000, 400), -resistDrag(1000, 400));
});

test("shipped products expose verified distribution and complete case-study content", () => {
  const notedbro = PROJECTS_DATA.find(project => project.id === 'notedbro')!;
  const dolphub = PROJECTS_DATA.find(project => project.id === 'dolphub')!;
  assert.match(notedbro.status, /open.source/i);
  assert.equal(notedbro.releaseUrl, 'https://github.com/fnzh-i/Notedbro/releases/tag/v1.1.0');
  assert.deepEqual(notedbro.technologies, ['Python', 'Markdown', 'Git']);
  assert.equal(dolphub.status, 'Live Product');
  assert.equal(dolphub.liveUrl, 'https://dolphub.tech');
  assert.equal(dolphub.repoUrl, 'https://github.com/dyeyyyccc/dolphub');
  for (const project of [notedbro, dolphub]) {
    assert.deepEqual(project.sections?.map(section => section.title), ['Problem & objective', 'My contribution', 'Engineering challenges', 'Release & availability']);
    assert.ok(project.sections?.every(section => section.body.length > 30));
  }
  assert.match(dolphub.sections!.find(section => section.title === 'My contribution')!.body, /shared with a collaborator/);
  assert.equal(dolphub.featured, false);
  assert.equal(PROJECTS_DATA.length, 14);
  assert.deepEqual([...PROJECTS_DATA.map(project => project.id)].sort(), ['dolphub','fnz-swarm','fnzracer','gltch','huling-piraso','matako','mdt_mobile_integration','notako','notchako','notedbro','redrum','tbp-ph','thocci','yapako'].sort());
});


test("development projects expose no private source, store or release actions; TBP public website is distinct from its CMS", () => {
  for (const id of ["fnzracer", "yapako", "matako"]) {
    const project = PROJECTS_DATA.find(p => p.id === id)!;
    assert.equal(project.releaseState, "in-development");
    assert.match(project.status, /in development/i);
    for (const value of [project.repoUrl, project.liveUrl, project.appStoreUrl, project.releaseUrl, project.software?.downloadUrl]) assert.equal(value, undefined, id);
  }
  const tbp = PROJECTS_DATA.find(p => p.id === "tbp-ph")!;
  assert.match(tbp.status, /CMS in development/i);
  assert.equal(tbp.liveUrl, "https://tbp-ph.vercel.app/");
  assert.equal(tbp.repoUrl, undefined);
  assert.equal(tbp.appStoreUrl, undefined);
  const swarm = PROJECTS_DATA.find(p => p.id === "fnz-swarm")!;
  assert.equal(swarm.releaseState, "open-source");
  assert.equal(swarm.repoUrl, "https://github.com/fnzh-i/FNZ-Swarm");
  assert.equal(swarm.software?.downloadUrl, undefined);
  assert.ok(PROJECTS_DATA.every(p => p.releaseState && p.schemaType));
  assert.ok(!PROJECTS_DATA.some(p => /st[- ]?pair/i.test(p.id + p.title)));
});
