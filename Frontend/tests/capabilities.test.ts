import test from "node:test";
import assert from "node:assert/strict";
import { capabilities, stackCategories } from "../src/app/components/data/capabilities.ts";
import { PROJECTS_DATA } from "../src/app/components/data/projectsData.ts";

test("Native Apple development covers verified iOS and macOS work without duplicate tools", () => {
  const apple = capabilities[2];
  const notako = PROJECTS_DATA.find((project) => project.id === "notako")!;
  const notchako = PROJECTS_DATA.find((project) => project.id === "notchako")!;
  assert.equal(capabilities.length, 4);
  assert.equal(apple.title, "Native Apple development");
  assert.equal(apple.description, "Building native iOS and macOS apps with fluid interfaces, signed local communication, accessible motion, and secure release engineering.");
  assert.deepEqual(apple.tools, [...new Set([...notako.technologies, ...notchako.technologies]), "iOS", "macOS"]);
  assert.equal(new Set(apple.tools).size, apple.tools.length);
  for (const technology of [...notako.technologies, ...notchako.technologies]) assert.ok(apple.tools.includes(technology));
  assert.equal(apple.reference, notako.title);
  assert.equal(apple.href, `/projects/${notako.id}`);
  assert.deepEqual(apple.secondary, { reference: notchako.title, href: `/projects/${notchako.id}` });
  for (const capability of capabilities) {
    for (const href of [capability.href, capability.secondary?.href].filter(Boolean)) assert.ok(PROJECTS_DATA.some((project) => href === `/projects/${project.id}`));
  }
});

test("Notchako becomes the flagship, MDT stays archived, and Android skills remain available", () => {
  assert.equal(PROJECTS_DATA.filter((project) => project.featured)[0].id, "notchako");
  const mdt = PROJECTS_DATA.find((project) => project.id === "mdt_mobile_integration")!;
  assert.equal(mdt.featured, false);
  for (const technology of ["Kotlin", "Retrofit"]) assert.ok(mdt.technologies.includes(technology));
  assert.match(mdt.summary, /Android/);
  const skills = stackCategories.flatMap((category) => category.items);
  for (const language of ["Java", "Kotlin"]) assert.ok(skills.includes(language));
  assert.ok(skills.includes("Android Studio"));
});
