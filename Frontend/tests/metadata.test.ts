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
  const title = "Evert Matthew Matias — Full Stack Software Engineer";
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
  assert.deepEqual(websites[0].alternateName, ["FN.SH", "fnsh.dev"]);
  assert.equal(websites[0].url, "https://fnsh.dev/");
  assert.ok(structured.some((entry) => entry["@type"] === "Person" && entry.jobTitle === "Full Stack Software Engineer"));
  assert.equal(structured.find(entry => entry["@type"] === "Person").email, CONTACT_EMAIL);
  assert.ok(html.includes(CONTACT_EMAIL));
  assert.match(html, /<noscript\s*>Evert Matthew Matias — Full Stack Software Engineer\./);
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
    assert.match(notako, /"operatingSystem":"iOS 18 or later"/);
    const notchako = await readFile(join(directory, "dist/projects/notchako/index.html"), "utf8");
    assert.match(notchako, /<title>Notchako — Native macOS Notch Utility \| FN.SH<\/title>/);
    assert.match(notchako, /"@type":"SoftwareApplication"/);
    assert.match(notchako, /"operatingSystem":"macOS 15 or later"/);
    assert.match(notchako, /"applicationCategory":"UtilitiesApplication"/);
    assert.match(notchako, /"downloadUrl":"https:\/\/github.com\/fnzh-i\/Notchako-Unbothered-Notch\/releases\/download\/v1.2.1\/Notchako-Direct-1.2.1.zip"/);
    assert.ok(!notchako.includes("installUrl"), "No unverified Mac App Store link");
    assert.match(notchako, /property="og:image"\s+content="https:\/\/fnsh.dev\/projects\/notchako.png"/);
    assert.match(notchako, /property="og:image:width" content="1440"/);
    assert.match(notchako, /property="og:image:height" content="900"/);
    assert.match(notchako, /Notchako/);
    assert.match(notchako, /"softwareVersion":"1.2.1"/);
    assert.match(await readFile(join(directory, "dist/sitemap.xml"), "utf8"), /<loc>https:\/\/fnsh.dev\/projects\/notchako<\/loc>/);
    const huling = await readFile(join(directory, "dist/projects/huling-piraso/index.html"), "utf8");
    assert.match(huling, /<title>Huling Piraso — Privacy-Preserving Computing \| Evert Matthew Matias<\/title>/);
    assert.match(notako, /<title>Notako — .* \| Evert Matthew Matias<\/title>/);
    assert.ok(!huling.includes("codeRepository"));
    for (const route of [
      "skills",
      "stack",
      "projects",
      "projects/redrum",
      "projects/mdt_mobile_integration",
      "projects/notako",
      "projects/notchako",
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

import { parse } from "parse5";
import { SEO_PAGES, getPageSeo, getProjectStructuredData, HOME_DESCRIPTION } from "../src/app/config/seo.ts";

// Parse actual HTML rather than counting text that may occur inside JSON or scripts.
function elements(html: string) {
  const result: { tag: string; attrs: Record<string, string> }[] = [];
  function walk(node: ReturnType<typeof parse> | object) {
    const current = node as { tagName?: string; attrs?: { name: string; value: string }[]; childNodes?: object[] };
    if (current.tagName) result.push({ tag: current.tagName, attrs: Object.fromEntries((current.attrs ?? []).map(a => [a.name, a.value])) });
    current.childNodes?.forEach(walk);
  }
  walk(parse(html));
  return result;
}

test("all built routes have exactly one consistent title, description, canonical and valid identity data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "fnsh-seo-"));
  try {
    for (const preview of [false, true]) {
      await mkdir(join(directory, "dist"), { recursive: true });
      await writeFile(join(directory, "dist/index.html"), await readFile(new URL("../index.html", import.meta.url), "utf8"));
      await promisify(execFile)(process.execPath, [fileURLToPath(new URL("../scripts/metadata.mjs", import.meta.url))], {
        cwd: directory, env: { ...process.env, VERCEL_ENV: preview ? "preview" : "production" },
      });
      const titles = new Set<string>();
      for (const page of SEO_PAGES) {
        const html = await readFile(join(directory, `dist/${page.path.slice(1)}/index.html`), "utf8");
        const tags = elements(html);
        const seo = getPageSeo(page.path);
        assert.equal(tags.filter(t => t.tag === "title").length, 1);
        assert.ok(html.includes(`<title>${seo.title}</title>`));
        titles.add(seo.title);
        for (const key of ["description", "og:description", "twitter:description", "og:title", "twitter:title", "og:url", "og:site_name", "og:image", "og:image:alt", "og:image:width", "og:image:height", "twitter:image", "twitter:image:alt"]) {
          const found = tags.filter(t => t.tag === "meta" && (t.attrs.name === key || t.attrs.property === key));
          assert.equal(found.length, 1, `${page.path}: ${key}`);
          if (key.endsWith("description")) assert.equal(found[0].attrs.content, seo.description);
          if (key.endsWith(":title")) assert.equal(found[0].attrs.content, seo.title);
          if (key === "og:image" || key === "twitter:image") assert.equal(found[0].attrs.content, seo.image);
          if (key.endsWith("image:alt")) assert.equal(found[0].attrs.content, seo.imageAlt);
        }
        assert.deepEqual(tags.filter(t => t.tag === "link" && t.attrs.rel === "canonical").map(t => t.attrs.href), [seo.canonical]);
        const robots = tags.filter(t => t.attrs.name === "robots");
        assert.equal(robots.length, preview ? 1 : 0);
        if (preview) assert.equal(robots[0].attrs.content, "noindex, nofollow");
        const structured = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g), m => JSON.parse(m[1]));
        const website = structured.filter(s => s["@type"] === "WebSite");
        const person = structured.filter(s => s["@type"] === "Person");
        assert.equal(website.length, 1);
        assert.equal(person.length, 1);
        assert.equal(website[0]["@id"], "https://fnsh.dev/#website");
        assert.equal(website[0].publisher["@id"], person[0]["@id"]);
        assert.deepEqual(person[0].sameAs, ["https://github.com/fnzh-i"]);
        assert.ok(person[0].knowsAbout.includes("Native iOS Development"));
      }
      assert.equal(titles.size, SEO_PAGES.length);
      const sitemap = await readFile(join(directory, "dist/sitemap.xml"), "utf8");
      assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), SEO_PAGES.map(p => getPageSeo(p.path).canonical));
      assert.ok(!sitemap.includes("lastmod"), "No invented modification dates");
      if (preview) assert.equal(await readFile(join(directory, "dist/robots.txt"), "utf8"), "User-agent: *\nDisallow: /\n");
    }
    assert.equal(getPageSeo("/about/").canonical, "https://fnsh.dev/about");
    assert.equal(getPageSeo("/projects/removed-scraper").indexable, false);
    assert.equal(getPageSeo("/").description, HOME_DESCRIPTION);
    assert.ok(HOME_DESCRIPTION.includes("Makati, Philippines"));
    assert.ok(!HOME_DESCRIPTION.includes("Manila"));
    const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
    assert.match(robots, /Disallow: \/api\//);
    assert.match(robots, /Allow: \/\n/);
    assert.match(robots, /Sitemap: https:\/\/fnsh.dev\/sitemap.xml/);
    const icon = await readFile(new URL("../public/favicon.png", import.meta.url));
    assert.equal(icon.readUInt32BE(16), 96);
    assert.equal(icon.readUInt32BE(20), 96);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("Vercel serves known route metadata and leaves unknown/API routes to real 404 handling", async () => {
  const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(config.buildCommand, "npm run build");
  assert.equal(config.outputDirectory, "dist");
  assert.match(pkg.scripts.build, /node scripts\/metadata.mjs/);
  assert.equal(config.rewrites.find((r: { source: string }) => r.source === "/about").destination, "/about/index.html");
  assert.ok(config.rewrites.every((r: {source:string;destination:string}) => r.destination !== "/index.html" && !r.source.includes("api")));
});


test("new catalog metadata keeps private work and unfinished releases out of download/source schema", () => {
  for (const slug of ["fnzracer", "yapako", "matako"]) {
    const structured = getProjectStructuredData(`/projects/${slug}`)!;
    assert.equal(structured["@type"], "CreativeWork");
    for (const key of ["downloadUrl", "installUrl", "codeRepository", "softwareVersion"]) assert.equal(Object.hasOwn(structured, key), false);
  }
  assert.equal(getPageSeo("/projects/st-pair").indexable, false);
  assert.equal(getProjectStructuredData("/projects/st-pair"), null);
  assert.equal(SEO_PAGES.length, 19);
});
