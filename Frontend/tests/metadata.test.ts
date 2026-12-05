import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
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
    for (const route of [
      "skills",
      "stack",
      "projects",
      "projects/redrum",
      "projects/mdt_mobile_integration",
      "projects/website-scraper",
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
