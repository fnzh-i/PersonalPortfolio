import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PROJECTS_DATA, projectImageSize } from "../src/app/components/data/projectsData.ts";
import { STORE_BADGES, storeBadge } from "../src/app/components/data/distribution.ts";
import { NOTCH_SIZES, NOTCH_SPRINGS, springDuration, springEasing, springPosition } from "../src/app/components/demos/notchakoMotion.ts";

const notchako = PROJECTS_DATA.find(project => project.id === "notchako")!;

test("Notchako registers verified identity, links, and landscape artwork", async () => {
  assert.equal(notchako.title, "Notchako");
  assert.equal(notchako.subtitle, "Unbothered Notch");
  assert.equal(notchako.category, "Independent macOS app");
  assert.equal(notchako.tagline, "Your notch, but effortlessly cool.");
  assert.match(notchako.summary, /local-first macOS workspace/i);
  for (const technology of ["Swift", "SwiftUI", "AppKit"]) assert.ok(notchako.technologies.includes(technology));
  assert.equal(notchako.repoUrl, "https://github.com/fnzh-i/Notchako-Unbothered-Notch");
  assert.equal(notchako.liveUrl, "https://notchako-website.vercel.app");
  assert.equal(notchako.releaseUrl, "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.2.1");
  assert.equal(notchako.software?.platform, "macos");
  assert.equal(notchako.software?.version, "1.2.1");
  assert.equal(notchako.software?.operatingSystem, "macOS 15 or later");
  // No public Mac App Store listing could be verified, so no store CTA is published.
  assert.equal(notchako.appStoreUrl, undefined);
  assert.equal(storeBadge(notchako), null);
  assert.equal(notchako.demo, "notchako");
  assert.deepEqual(projectImageSize(notchako), { width: 1440, height: 900 });
  // Read the PNG header: the cover must keep its landscape 16:10 shape, unlike Notako’s portrait frame.
  const png = await readFile(new URL("../public/projects/notchako.png", import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 900]);
  assert.ok(projectImageSize(notchako).width > projectImageSize(notchako).height);
  assert.ok(projectImageSize(PROJECTS_DATA.find(project => project.id === "notako")!).height > 1000);
  for (const shot of notchako.screenshots ?? []) {
    assert.equal(shot.width / shot.height, 1.6);
    assert.ok(shot.alt.length > 20);
    const webp = await readFile(new URL(`../public${shot.src}`, import.meta.url));
    assert.equal(webp.toString("ascii", 8, 12), "WEBP");
  }
});

test("Notchako case study keeps the requested sections and separates editions", () => {
  for (const title of ["Problem & objective", "Key features", "FluidMotion", "Engineering challenges", "Release & availability"]) assert.ok(notchako.sections?.some(section => section.title === title));
  assert.deepEqual(notchako.sections?.filter(section => section.lead).map(section => section.title), ["Problem & objective", "My contribution", "Key features"]);
  const release = notchako.sections!.find(section => section.title === "Release & availability")!;
  const releaseCopy = [release.body, ...(release.items ?? [])].join(" ");
  assert.match(releaseCopy, /notariz/i);
  assert.match(releaseCopy, /App Store/i);
  assert.equal(notchako.software?.downloadUrl, "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/download/v1.2.1/Notchako-Direct-1.2.1.zip");
  assert.ok(notchako.relatedLinks?.some(link => link.href.endsWith("browser-live-audio-v1.0.1")));
  assert.ok(notchako.relatedLinks?.some(link => link.href.endsWith("notchwho-v0.1.1")));
  const fluid = notchako.sections!.find(section => section.title === "FluidMotion")!;
  for (const term of ["RollingCounter", "99 → 100", "SoftEdgeMask", "FluidText", "FluidTextTransition", "FluidMotionConfig", "Reduce Motion"]) {
    assert.ok(fluid.items?.some(item => item.includes(term)), term);
  }
});

test("store badges never reuse the iOS artwork for macOS", () => {
  assert.notEqual(STORE_BADGES.ios.src, STORE_BADGES.macos.src);
  assert.equal(STORE_BADGES.macos.alt, "Download on the Mac App Store");
  const mac = storeBadge({ ...notchako, appStoreUrl: "https://apps.apple.com/app/id0000000000" })!;
  assert.equal(mac.src, "/badges/mac-app-store.svg");
  assert.equal(mac.label, "Download Notchako on the Mac App Store");
  const notako = storeBadge(PROJECTS_DATA.find(project => project.id === "notako")!)!;
  assert.equal(notako.src, "/projects/notako/app-store.svg");
  assert.equal(notako.label, "Download Notako on the App Store");
});

test("demo springs open with a small overshoot, close without one, and settle exactly", () => {
  const open = springEasing(NOTCH_SPRINGS.open), close = springEasing(NOTCH_SPRINGS.close);
  for (const curve of [open, close]) {
    assert.equal(curve.points[0], 0);
    assert.equal(curve.points.at(-1), 1);
    assert.match(curve.easing, /^linear\(0, /);
  }
  const peak = Math.max(...open.points);
  assert.ok(peak > 1.01 && peak < 1.08, `open overshoot ${peak}`);
  assert.ok(Math.max(...close.points) <= 1.001);
  assert.ok(close.durationMs < open.durationMs);
  assert.ok(Math.abs(springPosition(springDuration(NOTCH_SPRINGS.open), NOTCH_SPRINGS.open) - 1) < .002);
  assert.ok(NOTCH_SIZES.closed.width < NOTCH_SIZES.home.width && NOTCH_SIZES.custom.width <= 700);
});
