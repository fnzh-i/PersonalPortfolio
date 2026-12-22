import test from "node:test";
import assert from "node:assert/strict";
import { PROJECTS_DATA } from "../src/app/components/data/projectsData.ts";
import { capabilities, stackCategories } from "../src/app/components/data/capabilities.ts";
import { expressions } from "../src/app/components/mascot/bitEngine.ts";
import { guideContextSlug, resolveGuideContext, routeGuideContext } from "../src/app/features/undocumented/bitGuideRegistry.ts";

test("route guide resolves only public content and distinguishes unknown projects", () => {
  for (const [path, expected] of [
    ["/", "intro"], ["/about", "page-heading"], ["/skills", "page-heading"],
    ["/stack", "page-heading"], ["/projects", "page-heading"], ["/about/", "page-heading"],
    ["/404", "not-found"], ["/projects/unknown", "not-found"], ["/about/extra", "not-found"],
  ]) {
    const guide = routeGuideContext(path);
    assert.equal(guide?.id, expected);
    assert.ok(guide && expressions.includes(guide.expression));
    assert.equal(resolveGuideContext(path, expected)?.id, expected);
  }
  for (const path of ["/__bit", "/__fluid"]) {
    assert.equal(routeGuideContext(path), null);
    assert.equal(resolveGuideContext(path, "footer"), null);
  }
  for (const path of ["/", "/about", "/skills", "/stack", "/projects", "/projects/unknown"]) {
    for (const key of ["contact", "footer"]) assert.equal(resolveGuideContext(path, key)?.id, key);
  }
});

test("all actual project detail routes have distinct intros and catalog-grounded detail fields", () => {
  const intros = new Set<string>();
  for (const project of PROJECTS_DATA) {
    const path = "/projects/" + project.id;
    const guide = routeGuideContext(path)!;
    const overview = resolveGuideContext(path, "project:overview")!;
    assert.equal(guide.id, "page-heading");
    assert.equal(guide.detail, project.fullSummary);
    assert.equal(overview.id, "project:overview");
    assert.equal(overview.detail, project.fullSummary);
    assert.notEqual(overview.overview, guide.overview);
    assert.ok(overview.overview.length <= 120);
    assert.ok(guide.overview && guide.overview.length <= 120);
    assert.ok(expressions.includes(guide.expression));
    assert.equal(guide.href, path);
    intros.add(guide.overview);
    const technical = resolveGuideContext(path, "project:technical")!;
    assert.equal(technical.automatic, true);
    assert.notEqual(technical.overview, overview.overview);
    assert.notEqual(technical.overview, guide.overview);
    assert.ok(technical.overview.length <= 120);
    for (const section of project.sections ?? []) {
      const id = "project:section:" + guideContextSlug(section.title);
      const value = resolveGuideContext(path, id);
      assert.equal(value?.id, id);
      assert.equal(value?.detail, section.body);
      assert.equal(value?.automatic, true);
    }
    assert.equal(resolveGuideContext(path, "project:section:not-a-section"), null);
    assert.equal(resolveGuideContext(path, "selected-work"), null);
    const card = resolveGuideContext("/projects", "project:card:" + project.id);
    assert.equal(card?.href, path);
    assert.equal(card?.automatic, false);
    assert.equal(card?.overview, guide.overview);
    assert.equal(!!resolveGuideContext("/", "project:card:" + project.id), project.featured);
  }
  assert.equal(intros.size, PROJECTS_DATA.length);
  assert.equal(routeGuideContext("/projects/st-pair")?.id, "not-found");
  assert.equal(resolveGuideContext("/projects", "project:card:st-pair"), null);
});

test("availability and limitations remain candid for all featured and development work", () => {
  const guidance = (id: string) => routeGuideContext("/projects/" + id)!;
  assert.match(guidance("tbp-ph").overview, /CMS.*not deployed/i);
  assert.match(guidance("fnz-swarm").overview, /not unlimited agents/i);
  assert.match(guidance("fnz-swarm").detail, /rather than guaranteeing/i);
  for (const id of ["fnzracer", "yapako", "matako", "mdt_mobile_integration", "thocci"]) {
    assert.match(guidance(id).overview, /development/i);
  }
  assert.match(guidance("thocci").detail, /upstream|contribution/i);
  assert.match(guidance("huling-piraso").overview, /educational prototype/i);
  assert.match(guidance("gltch").overview, /prototype/i);
  for (const project of PROJECTS_DATA) {
    const guide = guidance(project.id);
    assert.ok(guide.href?.startsWith("/projects/"));
  }
});

test("major guides and explicit nested guides resolve only in their relevant route", () => {
  const home = ["intro", "selected-work", "capabilities", "github-activity", "experience", "about-me"];
  for (const key of home) assert.equal(resolveGuideContext("/", key)?.id, key);
  assert.equal(resolveGuideContext("/about", "profile")?.id, "profile");
  assert.equal(resolveGuideContext("/about", "experience")?.id, "experience");
  assert.equal(resolveGuideContext("/skills", "engineering-principles")?.id, "engineering-principles");
  assert.equal(resolveGuideContext("/stack", "stack")?.id, "stack");
  assert.equal(resolveGuideContext("/projects", "project-index")?.id, "project-index");
  assert.equal(resolveGuideContext("/stack", "selected-work"), null);
  assert.equal(resolveGuideContext("/about", "github-activity"), null);
  for (const capability of capabilities) {
    const key = "capability:" + guideContextSlug(capability.title);
    for (const path of ["/", "/about", "/skills"]) {
      assert.equal(resolveGuideContext(path, key)?.href, capability.href);
      assert.equal(resolveGuideContext(path, key)?.automatic, false);
    }
    assert.equal(resolveGuideContext("/projects", key), null);
  }
  for (const category of stackCategories) {
    const key = "stack:" + guideContextSlug(category.title);
    assert.equal(resolveGuideContext("/stack", key)?.automatic, false);
    assert.equal(resolveGuideContext("/", key), null);
  }
  for (const key of ["crowdsource", "alphaexplora", "fullstack", "education"]) {
    const id = "experience:" + key;
    assert.equal(resolveGuideContext("/", id)?.automatic, false);
    assert.equal(resolveGuideContext("/about", id)?.id, id);
    assert.equal(resolveGuideContext("/skills", id), null);
  }
  for (const key of ["constructor", "experience:constructor", "__proto__", "experience:toString", "not-found"]) {
    assert.equal(resolveGuideContext("/", key), null);
  }
});
