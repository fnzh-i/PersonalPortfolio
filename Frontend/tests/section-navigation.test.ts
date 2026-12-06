import test from "node:test";
import assert from "node:assert/strict";
import { activeSectionAt } from "../src/app/hooks/useActiveSection.ts";

const sections = [
  { id: "intro", top: 0 },
  { id: "short", top: 500 },
  { id: "tall", top: 580 },
  { id: "contact", top: 4000 },
];
test("section starts track short and tall sections in both directions with a header offset", () => {
  const at = (y: number, previous: string | null = null) =>
    activeSectionAt(sections, y, 900, 5000, 80, previous);
  assert.equal(at(0), "intro");
  assert.equal(at(380), "intro");
  assert.equal(at(410), "short");
  assert.equal(at(500), "tall");
  assert.equal(at(2500), "tall");
  assert.equal(at(410, "tall"), "short");
  assert.equal(at(380, "short"), "intro");
  assert.equal(activeSectionAt(sections, 410, 900, 5000, 10), "intro");
});
test("four-pixel hysteresis prevents flicker without blocking deliberate scroll changes", () => {
  assert.equal(activeSectionAt(sections, 3897, 900, 5000, 80, "intro"), "contact");
  assert.equal(activeSectionAt(sections, 397, 900, 5000, 80, "intro"), "intro");
  assert.equal(activeSectionAt(sections, 400, 900, 5000, 80, "intro"), "short");
  assert.equal(activeSectionAt(sections, 395, 900, 5000, 80, "short"), "short");
  assert.equal(activeSectionAt(sections, 390, 900, 5000, 80, "short"), "intro");
});
test("bottom, empty and non-scrollable documents have stable valid selections", () => {
  assert.equal(activeSectionAt(sections, 4099, 900, 5000, 80), "contact");
  assert.equal(activeSectionAt(sections, 0, 900, 800, 80), "intro");
  assert.equal(activeSectionAt([], 0, 900, 800, 80), null);
  assert.equal(
    activeSectionAt([{ id: "only", top: 0 }], 300, 500, 800, 80),
    "only",
  );
});

test("quarter markers use real ranges and omit short or unreachable intermediate targets", async () => {
  const { sectionMarkers, progressMarkerAt } = await import("../src/app/hooks/useActiveSection.ts");
  const markers = sectionMarkers(sections, 4100, 96);
  assert.deepEqual(markers.filter(m => m.sectionId === "intro").map(m => m.top), [0, 101, 202, 303]);
  assert.equal(markers.filter(m => m.sectionId === "short").length, 1);
  assert.equal(markers.filter(m => m.sectionId === "contact").length, 4);
  assert.equal(progressMarkerAt(markers, "intro", 205), "intro:0.5");
  assert.equal(progressMarkerAt(markers, "intro", 105), "intro:0.25");
  assert.ok(markers.every(m => m.top >= 0 && m.top <= 4100));
  const end = sectionMarkers([{ id: "a", top: 0 }, { id: "b", top: 950 }], 900, 96);
  assert.deepEqual(end.filter(m => m.sectionId === "b").map(m => m.progress), [0]);
});
