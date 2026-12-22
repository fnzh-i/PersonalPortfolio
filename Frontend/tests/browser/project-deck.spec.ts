import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const active = (page: Page) => page.locator('.deck-card[data-position="active"]');
const deck = (page: Page) => page.getByRole("region", { name: "Editorial Project Deck" });
test.beforeEach(async ({ page }) => {
  await page.route("**/api/github", (route) => route.fulfill({ status: 503, json: { error: "Unavailable" } }));
  await page.route("https://api.lanyard.rest/v1/users/*", (route) => route.fulfill({ status: 503, json: { success: false } }));
  await page.routeWebSocket("wss://api.lanyard.rest/socket", (socket) => { void socket.close({ code: 1011 }); });
});

test("Notchako defaults, controls wrap, indicators select, keyboard preserves focus, and project routes work", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('.deck-card')).toHaveCount(4);
  expect(await page.locator(".deck-card").evaluateAll(cards => cards.map(card => card.getAttribute("data-project")))).toEqual(["notchako", "notako", "fnz-swarm", "tbp-ph"]);
  await expect(page.locator('.deck-card[data-project="dolphub"]')).toHaveCount(0);
  await expect(active(page)).toHaveAttribute("data-project", "notchako");
  await expect(active(page).getByRole("link", { name: /View source/ })).toHaveAttribute("href", "https://github.com/fnzh-i/Notchako-Unbothered-Notch");
  await expect(active(page).getByRole("link", { name: /Get release/ })).toHaveAttribute("href", "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.2.1");
  await expect(deck(page).locator(".app-store-badge")).toHaveCount(0);
  await expect(deck(page).locator(".deck-release-action")).toHaveText("v1.2.1 · Notarized GitHub release");
  const distant = page.locator('.deck-card[data-position="offstage"]');
  await expect(distant).toHaveCount(1);
  await expect(distant).toHaveAttribute('inert');
  await expect(distant).toHaveAttribute('aria-hidden','true');
  await expect(distant.locator('.deck-select')).toHaveCount(0);
  await deck(page).getByRole("button", { name: "Previous project", exact: true }).click();
  await expect(active(page)).toHaveAttribute("data-project", "tbp-ph");
  await expect(active(page).locator('.deck-status')).toContainText('CMS in development');
  await deck(page).getByRole("button", { name: "Next project", exact: true }).click();
  await expect(active(page)).toHaveAttribute("data-project", "notchako");
  await deck(page).getByRole("button", { name: "Select project 2: Notako", exact: true }).click();
  await expect(active(page)).toHaveAttribute("data-project", "notako");
  await expect(active(page).getByRole("list", { name: "Notako recognition" })).toContainText("Made in the Philippines");
  await expect(active(page).getByText('#5 Productivity App')).toHaveCount(0);
  await expect(deck(page).getByRole("link", { name: "Download Notako on the App Store" })).toHaveAttribute("href", "https://apps.apple.com/ph/app/notako/id6806778468");
  await deck(page).getByRole("button", { name: "Select project 3: FNZ-Swarm", exact: true }).click();
  await expect(active(page)).toHaveAttribute("data-project", "fnz-swarm");
  await expect(active(page).getByRole("link", { name: /View source/ })).toHaveAttribute("href", "https://github.com/fnzh-i/FNZ-Swarm");
  const outgoing = active(page).getByRole("link", { name: "View FNZ-Swarm project" });
  await outgoing.focus();
  await page.keyboard.press("ArrowRight");
  await expect(active(page)).toHaveAttribute("data-project", "tbp-ph");
  await expect(deck(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(active(page)).toHaveAttribute("data-project", "notchako");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(active(page)).toHaveAttribute("data-project", "fnz-swarm");
  await expect(deck(page).getByRole("status")).toContainText("3 of 4: FNZ-Swarm");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(deck(page).getByRole("status")).toContainText("1 of 4: Notchako");
  await active(page).getByRole("link", { name: "View Notchako project" }).click();
  await expect(page).toHaveURL(/\/projects\/notchako$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Notchako");
});

test("both exposed background cards activate without following their internal links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await deck(page).scrollIntoViewIfNeeded();
  for (const side of ["previous", "next"] as const) {
    const button = page.locator(`.deck-card[data-position="${side}"] .deck-select`);
    const title = await button.getAttribute("aria-label");
    // Hit-test the exposed cover, just as a visitor does; never force a click
    // through the foreground card.
    const point = await button.evaluate((element) => {
      const box = element.getBoundingClientRect();
      for (let y = Math.max(box.top, 100) + 10; y < Math.min(box.bottom, innerHeight) - 10; y += 15) {
        for (let x = Math.max(box.left, 0) + 10; x < Math.min(box.right, innerWidth) - 10; x += 15) {
          if (document.elementFromPoint(x, y)?.closest(".deck-select") === element) return { x, y };
        }
      }
      return null;
    });
    expect(point).not.toBeNull();
    await page.mouse.click(point!.x, point!.y);
    await expect(active(page)).toHaveAccessibleName(new RegExp(title!.replace("Show ", "")));
    await expect(page).toHaveURL(/\/$/);
    await expect(active(page).locator(".deck-card-content")).not.toHaveAttribute("inert");
    await expect(page.locator('.deck-card:not([data-position="active"]) .deck-card-content[inert]')).toHaveCount(3);
    await page.waitForTimeout(460);
  }
});

test("inactive actions are excluded from keyboard focus; background selection hands focus back to the deck", async ({ page }) => {
  await page.goto("/");
  await deck(page).focus();
  for (let step = 0; step < 14; step++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.deck-card-content[inert]')))).toBe(false);
  }
  const select = deck(page).getByRole("button", { name: "Show TBP PH", exact: true });
  await select.focus();
  await page.keyboard.press("Enter");
  await expect(active(page)).toHaveAttribute("data-project", "tbp-ph");
  await expect(deck(page)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(deck(page)).not.toBeFocused();
});

test("touch swipes navigate in both directions while vertical swipes scroll the page", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5173" });
  try {
    const page = await context.newPage();
    await page.route("**/api/github", (route) => route.fulfill({ status: 503, json: {} }));
    await page.route("https://api.lanyard.rest/**", (route) => route.abort());
    await page.goto("/");
    await deck(page).scrollIntoViewIfNeeded();
    const client = await context.newCDPSession(page);
    const gesture = async (dx: number, dy: number) => {
      const box = await active(page).locator('.project-visual').boundingBox();
      const x = box!.x + box!.width * .5, y = box!.y + box!.height * .5;
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let step = 1; step <= 8; step++) {
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * step / 8, y: y + dy * step / 8 }] });
        await page.waitForTimeout(18);
      }
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await gesture(-110, 4);
    await expect(active(page)).toHaveAttribute("data-project", "notako");
    await page.waitForTimeout(460);
    await gesture(110, 4);
    await expect(active(page)).toHaveAttribute("data-project", "notchako");
    await page.waitForTimeout(460);
    const before = await page.evaluate(() => scrollY);
    await gesture(8, -120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 30);
    await expect(active(page)).toHaveAttribute("data-project", "notchako");
  } finally { await context.close(); }
});

test("all covers fit desktop, tablet, and 320px mobile in both themes with reduced motion", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      for (let index = 0; index < 4; index++) {
        await deck(page).getByRole("button", { name: `Select project ${index + 1}:`, exact: false }).click();
        const bounds = await active(page).boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const transition = await active(page).evaluate((el) => getComputedStyle(el).transitionDuration);
        expect(transition).toBe("0s");
        await expect(active(page).getByRole("link", { name: /View .* project/ })).toBeVisible();
      }
    }
  }
});

test("every active cover passes automated accessibility checks in both themes", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    for (let index = 0; index < 4; index++) {
      await deck(page).getByRole("button", { name: `Select project ${index + 1}:`, exact: false }).click();
      const results = await new AxeBuilder({ page }).include("#selected-work").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations).toEqual([]);
    }
  }
});

test("archive retains every project, keeps Dolphub, removes scraper, and exposes only available actions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "All projects", exact: false }).first().click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('.project-card')).toHaveCount(14);
  await page.getByRole("button", { name: /Other projects/ }).click();
  await expect(page.locator('.project-card.project-dolphub')).toHaveCount(1);
  await expect(page.locator('.project-dolphub').getByRole("link", { name: "Live site ↗" })).toHaveAttribute("href", "https://dolphub.tech");
  await page.getByRole("button", { name: /Featured/ }).click();
  await expect(page.locator('.project-card')).toHaveCount(4);
  await expect(page.locator('.project-notchako').getByRole("link", { name: "Release ↗" })).toHaveAttribute("href", "https://github.com/fnzh-i/Notchako-Unbothered-Notch/releases/tag/v1.2.1");
  await page.getByRole("button", { name: /All work/ }).click();
  await expect(page.getByText("Website Scraper")).toHaveCount(0);
  await page.getByRole("link", { name: "Explore Huling Piraso", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Huling Piraso");
  await expect(page.getByRole("link", { name: /View repository|Visit live site/ })).toHaveCount(0);
});

test("capture Editorial Project Deck previews", async ({ page }) => {
  for (const width of [1440, 768, 390, 320]) {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: 1100 });
      await page.emulateMedia({ colorScheme, reducedMotion: "no-preference" });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#selected-work').scrollIntoViewIfNeeded();
      await page.locator('#selected-work img').evaluateAll((images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
      await page.waitForTimeout(500);
      await page.locator('#selected-work').screenshot({ style: '.site-header, .skip-link, .scroll-rail { visibility: hidden !important; }', path: `../previews/editorial-deck/${width}-${colorScheme}.png` });
      if (width === 1440) {
        for (const index of [2, 3, 4]) {
          await deck(page).getByRole("button", { name: `Select project ${index}:`, exact: false }).click();
          await page.waitForTimeout(500);
          await page.locator('#selected-work').screenshot({ style: '.site-header, .skip-link, .scroll-rail { visibility: hidden !important; }', path: `../previews/editorial-deck/1440-${colorScheme}-${index}.png` });
        }
      }
    }
  }
});

test("normal-motion fan stays inside the section, keeps its layout stable, and handles rapid navigation", async ({ page }) => {
  for (const width of [320, 390, 640, 768, 1024, 1100, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const before = await page.locator('.deck-stage').boundingBox();
    const next = deck(page).getByRole("button", { name: "Next project", exact: true });
    for (let i = 0; i < 5; i++) await next.click();
    await expect(active(page)).toHaveAttribute("data-project", "notako");
    await page.waitForTimeout(500);
    const after = await page.locator('.deck-stage').boundingBox();
    expect(after!.height).toBe(before!.height);
    const stage = await page.locator('.deck-stage').boundingBox();
    if (width >= 640) {
      const boxes = await page.locator('.deck-card').evaluateAll((cards) => cards.map((el) => {
        const r = el.getBoundingClientRect(); return { left: r.left, right: r.right };
      }));
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(stage!.x - 1);
        expect(box.right).toBeLessThanOrEqual(stage!.x + stage!.width + 1);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("mouse drag follows pointer, snaps back, suppresses clicks, and cancels safely", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#selected-work img").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await deck(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const stage = page.locator('.deck-stage');
  const point = async () => {
    const box = await active(page).locator('.project-visual').boundingBox();
    return { x: box!.x + box!.width / 2, y: box!.y + 80 };
  };
  let p = await point();
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x - 35, p.y + 1, { steps: 5 });
  await expect(stage).toHaveAttribute('data-dragging', 'true');
  expect(await stage.evaluate(el => parseFloat((el as HTMLElement).style.getPropertyValue('--drag-x')))).toBeLessThan(-25);
  await page.waitForTimeout(180); // A short, slow gesture must snap back.
  await page.mouse.up();
  await expect(active(page)).toHaveAttribute('data-project', 'notchako');
  await expect(stage).not.toHaveAttribute('data-dragging');
  await page.waitForTimeout(450);
  for (const dx of [-160, 160]) {
    p = await point();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x + dx, p.y, { steps: 10 });
    await page.mouse.up();
    await expect(active(page)).toHaveAttribute('data-project', dx < 0 ? 'notako' : 'notchako');
    await expect(page).toHaveURL(/\/$/);
    await page.waitForTimeout(450);
  }
  for (const cancel of ['pointercancel', 'resize', 'blur', 'theme', 'lostpointercapture']) {
    p = await point();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x - 60, p.y);
    await expect(stage).toHaveAttribute('data-dragging', 'true');
    if (cancel === 'theme') await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
    else if (cancel === 'resize' || cancel === 'blur') await page.evaluate(type => window.dispatchEvent(new Event(type)), cancel);
    else await stage.dispatchEvent(cancel, { pointerId: 1 });
    await expect(stage).not.toHaveAttribute('data-dragging');
    await page.mouse.up();
    await expect(active(page)).toHaveAttribute('data-project', 'notchako');
    await page.waitForTimeout(450);
  }
  // A drag's compatibility click cannot select a background card or follow a link.
  p = await point();
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x - 130, p.y);
  await page.mouse.up();
  await expect(active(page)).toHaveAttribute('data-project', 'notako');
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(450);
  await active(page).getByRole('link', { name: /View .* project/ }).click();
  await expect(page).toHaveURL(/\/projects\/notako$/);
});

test("rounded neutral surfaces hover without changing the section layout", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await deck(page).scrollIntoViewIfNeeded();
  const surface = active(page).locator('.deck-card-surface');
  const before = await page.locator('.deck-stage').boundingBox();
  await surface.hover();
  await page.waitForTimeout(250);
  expect(await surface.evaluate(el => getComputedStyle(el).transform)).not.toBe('none');
  expect((await page.locator('.deck-stage').boundingBox())!.height).toBe(before!.height);
  for (const card of await page.locator('.deck-card-surface').all()) {
    const style = await card.evaluate(el => {
      const s = getComputedStyle(el); return { radius: parseFloat(s.borderTopLeftRadius), top: s.borderTopColor, bottom: s.borderBottomColor, width: s.borderTopWidth, overflow: s.overflow };
    });
    expect(style.radius).toBeGreaterThanOrEqual(20);
    expect(style.top).toBe(style.bottom);
    expect(style.width).toBe('1px');
    expect(style.overflow).toBe('hidden');
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => surface.evaluate(el => getComputedStyle(el).transform)).toBe('none');
});
