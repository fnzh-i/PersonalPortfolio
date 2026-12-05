import test from "node:test";
import assert from "node:assert/strict";
import { portraitDirection } from "../src/app/services/portrait.ts";

test("portrait looks toward all eight cursor directions in screen coordinates", () => {
  const cases = [
    [2, 0, "right"],
    [2, 2, "down-right"],
    [0, 2, "down"],
    [-2, 2, "down-left"],
    [-2, 0, "left"],
    [-2, -2, "up-left"],
    [0, -2, "up"],
    [2, -2, "up-right"],
  ] as const;
  for (const [x, y, expected] of cases)
    assert.equal(portraitDirection(x, y), expected);
});
test("portrait stays neutral near the face and does not jitter at sector boundaries", () => {
  assert.equal(portraitDirection(0.1, 0.1, "left"), "default");
  const justAcrossBoundary = Math.PI / 8 + 0.03;
  assert.equal(
    portraitDirection(
      Math.cos(justAcrossBoundary),
      Math.sin(justAcrossBoundary),
      "right",
    ),
    "right",
  );
  const clearlyDiagonal = Math.PI / 8 + 0.15;
  assert.equal(
    portraitDirection(
      Math.cos(clearlyDiagonal),
      Math.sin(clearlyDiagonal),
      "right",
    ),
    "down-right",
  );
  assert.equal(portraitDirection(-2, -0.01, "left"), "left");
});

test("every portrait is actual variable-radius halftone vector artwork", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const name of [
    "default",
    "hover",
    "left",
    "right",
    "up",
    "down",
    "up-left",
    "up-right",
    "down-left",
    "down-right",
  ]) {
    const svg = await readFile(
      new URL(`../public/images/portraits/${name}.svg`, import.meta.url),
      "utf8",
    );
    const radii = [...svg.matchAll(/a(\d+\.\d+) /g)].map((match) =>
      Number(match[1]),
    );
    assert.ok(radii.length > 1000, `${name} must contain dot paths`);
    assert.ok(
      new Set(radii).size > 16,
      `${name} must vary dot sizes with shading`,
    );
    assert.ok(
      Math.max(...radii) - Math.min(...radii) > 1,
      `${name} must preserve a tonal range`,
    );
    assert.equal(
      svg.includes("<rect"),
      false,
      `${name} must not have a rectangular background`,
    );
    assert.ok(
      svg.includes('data-halftone-grid="256"'),
      `${name} must use the finer dot grid`,
    );
    assert.ok(
      svg.includes('clip-path="url(#cutout)"'),
      `${name} must clip dots to the subject`,
    );
    assert.equal(
      svg.includes("<image"),
      false,
      `${name} must be dots rather than a photograph with an overlay`,
    );
  }
});
