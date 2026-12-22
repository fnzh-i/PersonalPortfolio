import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const notch = (page: Page) => page.locator(".nk-notch");
const notchWidth = (page: Page) => notch(page).evaluate(el => el.getBoundingClientRect().width);
const status = (page: Page) => page.locator(".notchako-demo [role=status]");

// Record any attempt to reach native capabilities. The demonstration must never make one.
async function recordPermissions(target: Page | import("@playwright/test").BrowserContext) {
  await target.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, { permissionCalls: calls });
    const wrap = (target: object | undefined, key: string) => {
      if (target && key in target) Object.defineProperty(target, key, { configurable: true, value: () => { calls.push(key); return Promise.reject(new Error("blocked")); } });
    };
    wrap(navigator.mediaDevices, "getUserMedia");
    wrap(navigator.mediaDevices, "getDisplayMedia");
    wrap(navigator.permissions, "query");
    wrap(window, "showOpenFilePicker");
    wrap(window.Notification, "requestPermission");
  });
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/github", route => route.fulfill({ status: 503, json: {} }));
  await page.route("https://api.lanyard.rest/**", route => route.abort());
  await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => { void socket.close(); });
  await recordPermissions(page);
});

test("Notchako case study, links, artwork, and metadata", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/notchako");
  await expect(page).toHaveTitle("Notchako — Native macOS Notch Utility | FN.SH");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://fnsh.dev/projects/notchako");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notchako.");
  for (const heading of ["Behind the build.", "Problem & objective", "Key features", "Technical approach", "FluidMotion", "Engineering challenges", "Release & availability", "Screenshots"]) {
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  // Problem and features lead into the technical approach.
  const order = await page.locator(".project-overview h3").allTextContents();
  expect(order.indexOf("Key features")).toBeLessThan(order.indexOf("Technical approach"));
  await expect(page.getByRole("link", { name: "Download v1.2.1 from GitHub ↗" })).toHaveAttribute("href", "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.2.1");
  await expect(page.getByRole("link", { name: "View repository ↗" })).toHaveAttribute("href", "https://github.com/fnzh-i/Notchako-Unbothered-Notch");
  await expect(page.getByRole("link", { name: "Visit live site ↗" })).toHaveAttribute("href", "https://notchako-website.vercel.app");
  // Neither the iOS badge nor an unverified Mac App Store link appears.
  await expect(page.locator(".app-store-badge")).toHaveCount(0);
  await expect(page.locator('img[src="/projects/notako/app-store.svg"]')).toHaveCount(0);
  const shots = page.locator(".project-screenshots img");
  await expect(shots).toHaveCount(6);
  for (const shot of await shots.all()) {
    await shot.scrollIntoViewIfNeeded();
    await expect.poll(() => shot.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const { natural, rendered } = await shot.evaluate(el => {
      const image = el as HTMLImageElement, box = image.getBoundingClientRect();
      return { natural: image.naturalWidth / image.naturalHeight, rendered: box.width / box.height };
    });
    expect(natural).toBeCloseTo(1.6, 2);
    expect(rendered).toBeCloseTo(1.6, 1);
  }
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://fnsh.dev/projects/notchako.png");
  // Audit settled text, not fluid reveal frames that are mid-fade by design.
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator("[data-fluid-active], [data-fluid-pending]")).toHaveCount(0);
  const results = await new AxeBuilder({ page }).include(".container").analyze();
  expect(results.violations.filter(v => ["critical", "serious"].includes(v.impact ?? ""))).toEqual([]);
});

test("demonstration opens on hover, switches pages, and closes with spring motion", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects/notchako");
  await expect(page.locator(".notchako-demo")).toBeVisible();
  await expect(page.locator(".notchako-demo")).toContainText("Demonstration · sample data · no permissions requested");
  const closed = await notchWidth(page);
  await notch(page).hover();
  await expect(status(page)).toHaveText("Notch expanded: Home.");
  // Mid-flight sample: the CSS spring overshoots past the target before settling.
  const samples: number[] = [];
  for (let i = 0; i < 20; i++) { samples.push(await notchWidth(page)); await page.waitForTimeout(25); }
  await page.waitForTimeout(700);
  const open = await notchWidth(page);
  expect(open).toBeGreaterThan(closed * 2.5);
  expect(Math.max(...samples)).toBeGreaterThan(open);
  await expect(page.locator(".nk-battery")).toContainText("71%");
  await expect(page.locator(".nk-notch")).toContainText("Midnight Drive");
  await page.getByRole("button", { name: "Shelf", exact: true }).click();
  await expect(page.getByRole("button", { name: "Shelf", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("list", { name: "Sample shelf items" }).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("img", { name: "AirDrop target (not active in this demonstration)", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Customize", exact: true }).click();
  await expect(status(page)).toHaveText("Notch expanded: Customize.");
  await page.waitForTimeout(700);
  expect(await notchWidth(page)).toBeGreaterThan(open);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(status(page)).toHaveText("Notch expanded: Home.");
  await page.mouse.move(20, 880);
  await expect(status(page)).toHaveText(/Notch collapsed/);
  await page.waitForTimeout(600);
  expect(await notchWidth(page)).toBeCloseTo(closed, 0);
  expect(await page.evaluate(() => (window as unknown as { permissionCalls: string[] }).permissionCalls)).toEqual([]);
});

test("keyboard and touch activation, with reduced motion respected", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce", baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5173" });
  try {
    await recordPermissions(context);
    const page = await context.newPage();
    await page.route("**/api/github", route => route.fulfill({ status: 503, json: {} }));
    await page.route("https://api.lanyard.rest/**", route => route.abort());
    await page.goto("/projects/notchako");
    await page.locator(".notchako-demo").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const box = await page.locator(".notchako-demo").boundingBox();
    expect(box!.width).toBeLessThanOrEqual(390);
    await page.locator(".nk-trigger").tap();
    await expect(status(page)).toHaveText("Notch expanded: Home.");
    // Reduced motion: no spring duration, no squash, no looping bars.
    expect(await notch(page).evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThanOrEqual(.001);
    expect(await page.locator(".nk-bars i").first().evaluate(el => getComputedStyle(el).animationName)).toBe("none");
    expect(await page.evaluate(() => document.getAnimations().filter(a => (a.effect as KeyframeEffect | null)?.target instanceof Element && ((a.effect as KeyframeEffect).target as Element).closest(".nk-squash") && a.playState === "running").length)).toBe(0);
    await page.locator(".project-overview h2").tap();
    await expect(status(page)).toHaveText(/Notch collapsed/);
    await page.locator(".nk-trigger").focus();
    await page.keyboard.press("Enter");
    await expect(status(page)).toHaveText("Notch expanded: Home.");
    await expect(page.getByRole("button", { name: "Home", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(status(page)).toHaveText("Notch expanded: Shelf.");
    await page.keyboard.press("Escape");
    await expect(status(page)).toHaveText(/Notch collapsed/);
    await expect(page.locator(".nk-trigger")).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { permissionCalls: string[] }).permissionCalls)).toEqual([]);
  } finally { await context.close(); }
});

test("light, dark, tablet, and mobile layouts keep the demo and gallery in bounds", async ({ page }) => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
    for (const theme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto("/projects/notchako");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator(".notchako-demo")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const canvas = await page.locator(".nk-canvas").boundingBox(), frame = await page.locator(".notchako-demo").boundingBox();
      expect(canvas!.x).toBeGreaterThanOrEqual(frame!.x - 1);
      expect(canvas!.x + canvas!.width).toBeLessThanOrEqual(frame!.x + frame!.width + 1);
      if ([390, 768, 1440].includes(width)) {
        await page.locator(".nk-trigger").click();
        await page.locator(".detail-demo").screenshot({ path: `../previews/notchako/demo-${width}-${theme}.png` });
        await page.screenshot({ path: `../previews/notchako/detail-${width}-${theme}.png`, fullPage: true });
      }
    }
  }
});

test("selecting the Notchako cover gives BIT one contextual reaction, not one per drag frame", async ({ page }) => {
  // Suppress setup dialogue so the preliminary selection cannot consume the shared cooldown.
  await page.addInitScript(() => { Math.random = () => 0.999999; });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-undocumented-ready", "true");
  // Notchako now starts selected. Move away before recording the contextual change.
  await page.getByRole("button", { name: "Select project 2: Notako", exact: true }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const events: string[] = [];
    document.addEventListener("bit:project", event => events.push((event as CustomEvent<{ id: string }>).detail.id));
    Object.assign(window, { projectEvents: events });
  });
  const section = page.locator("#selected-work");
  await section.evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await page.waitForTimeout(800);
  // Now pass the probability gate and pick the first common contextual line.
  await page.evaluate(() => { Math.random = () => 0; });
  await page.getByRole("button", { name: "Select project 1: Notchako", exact: true }).click();
  await expect(page.locator(".bit-dialogue")).toHaveText("Finally, another rounded rectangle.");
  await expect(page.locator(".bit-companion svg")).toHaveAttribute("data-expression", "wink");
  // A slow drag that snaps back changes nothing; a full drag dispatches exactly one event.
  const stage = page.locator(".deck-stage");
  const box = await page.locator('.deck-card[data-position="active"] .project-visual').boundingBox();
  const x = box!.x + box!.width / 2, y = box!.y + 80;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x - 180, y, { steps: 24 });
  await page.mouse.up();
  await expect(stage).not.toHaveAttribute("data-dragging");
  const events = await page.evaluate(() => (window as unknown as { projectEvents: string[] }).projectEvents);
  expect(events).toEqual(["notchako", "notako"]);
  // The shared cooldown keeps the next selection quiet; BIT returns to its usual state afterwards.
  await page.getByRole("button", { name: "Select project 1: Notchako", exact: true }).click();
  await expect(page.locator(".bit-dialogue")).not.toHaveText("The notch has officially been employed.");
  await expect(page.locator(".bit-dialogue")).toHaveCount(0, { timeout: 8000 });
  await expect(page.locator(".bit-companion svg")).not.toHaveAttribute("data-expression", "wink", { timeout: 8000 });
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem("fnsh-achievements-v1") ?? "{}"));
  expect([...progress.exploredProjects].sort()).toEqual(["notako", "notchako"]);
});
