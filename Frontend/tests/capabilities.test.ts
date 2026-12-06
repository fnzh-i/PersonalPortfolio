import test from "node:test";
import assert from "node:assert/strict";
import { capabilities, stackCategories } from "../src/app/components/data/capabilities.ts";
import { PROJECTS_DATA } from "../src/app/components/data/projectsData.ts";

test("Mobile development features the existing Notako project and verified iOS stack", () => {
  const mobile = capabilities[2];
  const notako = PROJECTS_DATA.find((project) => project.id === "notako")!;
  assert.equal(mobile.title, "Mobile development");
  assert.equal(mobile.description, "Building native, privacy-focused iOS applications. From thoughtful user experiences to on-device data management and App Store distribution.");
  assert.deepEqual(mobile.tools, ["Swift", "SwiftUI", "SwiftData", "iOS"]);
  assert.deepEqual(mobile.tools.slice(0, -1), notako.technologies);
  assert.equal(mobile.reference, notako.title);
  assert.equal(mobile.href, `/projects/${notako.id}`);
  for (const capability of capabilities) {
    assert.ok(PROJECTS_DATA.some((project) => capability.href === `/projects/${project.id}`));
  }
});

test("Notako stays first, MDT stays featured and archived, and Android skills remain available", () => {
  assert.equal(PROJECTS_DATA.filter((project) => project.featured)[0].id, "notako");
  const mdt = PROJECTS_DATA.find((project) => project.id === "mdt_mobile_integration")!;
  assert.ok(mdt.featured);
  for (const technology of ["Kotlin", "Retrofit"]) assert.ok(mdt.technologies.includes(technology));
  assert.match(mdt.summary, /Android/);
  const skills = stackCategories.flatMap((category) => category.items);
  for (const language of ["Java", "Kotlin"]) assert.ok(skills.includes(language));
  assert.ok(skills.includes("Android Studio"));
});
