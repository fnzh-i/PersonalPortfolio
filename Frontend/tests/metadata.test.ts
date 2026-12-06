import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { CONTACT_EMAIL } from "../src/app/config/site.ts";
test("homepage declares the requested search title and personal site identity without JavaScript", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const title = "Evert Matthew Matias - Full Stack Software Engineer";
  assert.ok(html.includes(`<title>${title}</title>`));
  for (const selector of ['property="og:title"', 'name="twitter:title"']) {
    assert.match(html, new RegExp(`<meta\\s+${selector}\\s+content="${title}"`));
  }
  assert.match(html, /property="og:site_name" content="Evert Matthew Matias"/);
  const structured = Array.from(
    html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
    (match) => JSON.parse(match[1]),
  );
  const websites = structured.filter((entry) => entry["@type"] === "WebSite");
  assert.equal(websites.length, 1);
  assert.equal(websites[0].name, "Evert Matthew Matias");
  assert.equal(websites[0].alternateName, "FN.SH");
  assert.equal(websites[0].url, "https://fnsh.dev/");
  assert.ok(structured.some((entry) => entry["@type"] === "Person" && entry.jobTitle === "Full Stack Software Engineer"));
  assert.equal(structured.find(entry => entry["@type"] === "Person").email, CONTACT_EMAIL);
  assert.ok(html.includes(CONTACT_EMAIL));
  assert.match(html, /<noscript\s*>Evert Matthew Matias - Full Stack Software Engineer\./);
});
test("build generates unique crawlable metadata for every route and structured project data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "fnsh-metadata-"));
  try {
    await mkdir(join(directory, "dist"));
    await writeFile(
      join(directory, "dist/index.html"),
      await readFile(new URL("../index.html", import.meta.url), "utf8"),
    );
    await promisify(execFile)(
      process.execPath,
      [fileURLToPath(new URL("../scripts/metadata.mjs", import.meta.url))],
      { cwd: directory },
    );
    const about = await readFile(
      join(directory, "dist/about/index.html"),
      "utf8",
    );
    assert.ok(about.includes(`"email": "${CONTACT_EMAIL}"`));
    assert.match(about, /<title>About — Evert Matthew Matias/);
    assert.match(about, /rel="canonical" href="https:\/\/fnsh.dev\/about"/);
    for (const selector of [
      'name="description"',
      'property="og:description"',
      'name="twitter:description"',
    ]) {
      assert.match(
        about,
        new RegExp(
          `<meta\\s+${selector}\\s+content="Meet Evert Matthew Matias`,
        ),
      );
    }
    const project = await readFile(
      join(directory, "dist/projects/gltch/index.html"),
      "utf8",
    );
    assert.match(project, /"@type":"SoftwareSourceCode"/);
    assert.match(project, /https:\/\/github.com\/fnzh-i\/GLTCH/);
    const notako = await readFile(join(directory, "dist/projects/notako/index.html"), "utf8");
    assert.match(notako, /"@type":"SoftwareApplication"/);
    assert.match(notako, /"installUrl":"https:\/\/apps.apple.com/);
    const huling = await readFile(join(directory, "dist/projects/huling-piraso/index.html"), "utf8");
    assert.ok(!huling.includes("codeRepository"));
    for (const route of [
      "skills",
      "stack",
      "projects",
      "projects/redrum",
      "projects/mdt_mobile_integration",
      "projects/notako",
      "projects/huling-piraso",
    ])
      assert.ok(
        (
          await readFile(join(directory, `dist/${route}/index.html`), "utf8")
        ).includes(`https://fnsh.dev/${route}`),
      );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
