import { test, expect } from "@playwright/test";
import { rawPresence } from "../fixtures/lanyard";

const sizes = [[320,568],[375,812],[390,844],[768,1024],[1024,768],[1280,720],[1280,800],[1366,768],[1440,900],[1920,1080],[2560,1440]];
test.beforeEach(async ({ page }) => {
  await page.route("**/api/github", route => route.fulfill({ status: 503, json: {} }));
  await page.route("https://api.lanyard.rest/v1/users/*", route => route.fulfill({ json: { success: true, data: rawPresence() } }));
  await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => {
    socket.onMessage(message => { if (JSON.parse(String(message)).op === 2) socket.send(JSON.stringify({ op: 0, t: "INIT_STATE", d: rawPresence() })); });
    socket.send(JSON.stringify({ op: 1, d: { heartbeat_interval: 30000 } }));
  });
  await page.route("https://i.scdn.co/**", route => route.abort());
});
for (const theme of ["light", "dark"] as const) {
  test(`${theme}: responsive matrix, complete desktop compositions and contact links`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "no-preference" });
    const measurements = [];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await expect(page.locator(".presence-connection")).toHaveText("Live connection");
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("#introduction .live-presence")).toHaveCount(1);
      await expect(page.locator('.scroll-rail a[href="/#live-presence"]')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator('#contact a[href="mailto:fanshi.dev@gmail.com"]')).toHaveCount(2);
      const hero = await page.locator("#introduction").boundingBox();
      const work = await page.locator("#selected-work").boundingBox();
      measurements.push({ width, height, hero: hero!.height, work: work!.height });
      if (width >= 1024) {
        expect(hero!.y + hero!.height, `${width}×${height}: hero bottom`).toBeLessThanOrEqual(height + 1);
        await page.locator("#selected-work").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
        const bounds = await page.locator("#selected-work").boundingBox();
        expect(bounds!.y + bounds!.height, `${width}×${height}: work bottom`).toBeLessThanOrEqual(height + 1);
        const stage = await page.locator(".deck-stage").boundingBox();
        for (const box of await page.locator(".deck-card").evaluateAll(cards => cards.map(card => { const b = card.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; }))) {
          expect(box.top).toBeGreaterThanOrEqual(stage!.y);
          expect(box.bottom).toBeLessThanOrEqual(stage!.y + stage!.height);
          expect(box.left).toBeGreaterThanOrEqual(stage!.x);
          expect(box.right).toBeLessThanOrEqual(stage!.x + stage!.width);
        }
      }
      if ([390,1280,1366,1440].includes(width) && height !== 800) {
        await page.evaluate(() => scrollTo({top: 0, behavior: "instant"}));
        if (width >= 1024) await expect(page.locator('.scroll-rail [aria-current="location"]')).toHaveAttribute("href", "/#introduction");
        await page.screenshot({path: `../previews/viewport-refinement/${width}-${height}-${theme}-hero.png`});
        if (width < 768) await page.locator("#introduction").screenshot({path: `../previews/viewport-refinement/${width}-${height}-${theme}-hero-full.png`});
        await page.locator("#selected-work").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
        if (width >= 1024) await expect(page.locator('.scroll-rail [aria-current="location"]')).toHaveAttribute("href", "/#selected-work");
        await page.screenshot({path: `../previews/viewport-refinement/${width}-${height}-${theme}-work.png`});
      }
    }
    console.log(theme, JSON.stringify(measurements));
  });
}

test("quarters track in both directions, keyboard exploration and aliases remain reachable", async ({ page }) => {
  await page.setViewportSize({width:1280,height:720});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const rail = page.getByRole("navigation", {name:"Page sections"});
  const quarter = rail.getByRole("button", {name:"Selected work — 25% progress", exact:true});
  await quarter.click();
  await expect(quarter).toHaveAttribute("data-active","true");
  await page.keyboard.press("ArrowDown");
  const half = rail.getByRole("button", {name:"Selected work — 50% progress",exact:true});
  await expect(half).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(half).toHaveAttribute("data-active","true");
  await page.screenshot({path:"../previews/viewport-refinement/rail-half-progress.png"});
  await quarter.click();
  await expect(quarter).toHaveAttribute("data-active","true");
  expect(await rail.locator('button:not([tabindex="-1"])').count()).toBe(0);
  for (const id of ["presence", "live-presence"]) {
    await page.goto(`/#${id}`);
    await expect(page.locator(".live-presence")).toBeInViewport();
  }
});

test("short windows and enlarged text grow naturally with reachable actions", async ({page}) => {
  for (const [width, height] of [[1280, 480], [640, 360]]) {
    // 640 × 360 is the layout viewport of a 1280 × 720 screen at 200% zoom.
    await page.setViewportSize({width, height});
    await page.goto("/");
    await page.addStyleTag({content: "html { font-size: 200%; } .hero-description, .deck-description { font-size: 24px; }"});
    for (const target of [".hero-actions a", '.deck-card[data-position="active"] .deck-actions a']) {
      const link = page.locator(target).first();
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("live changes reserve the hero layout while long public details remain accessible", async ({ page }) => {
  let update: ((value: ReturnType<typeof rawPresence>) => void) | undefined;
  await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => {
    update = value => socket.send(JSON.stringify({op:0,t:"PRESENCE_UPDATE",d:value}));
    socket.onMessage(message => { if (JSON.parse(String(message)).op === 2) update!(rawPresence()); });
    socket.send(JSON.stringify({op:1,d:{heartbeat_interval:30000}}));
  });
  await page.setViewportSize({width:1280,height:720});
  await page.goto("/");
  await expect(page.locator(".presence-connection")).toHaveText("Live connection");
  const initial = (await page.locator("#introduction").boundingBox())!.height;
  const long = rawPresence();
  long.discord_user.global_name = "A very long public account name ".repeat(10);
  long.activities[0].state = "A long custom status ".repeat(30);
  long.activities[1].name = "A long application name ".repeat(20);
  long.activities[1].details = "Accessible public activity details ".repeat(30);
  long.spotify.song = "A long song title ".repeat(30);
  long.spotify.artist = "A long artist credit ".repeat(30);
  update!(long);
  await expect(page.locator(".presence-name")).toContainText("A very long public");
  expect((await page.locator("#introduction").boundingBox())!.height).toBe(initial);
  await expect(page.getByRole("region",{name:"Shared application activities"})).toContainText("Accessible public activity details ".repeat(10).trim());
  for (const status of ["offline", "online"]) {
    update!(rawPresence(status));
    await expect(page.locator(".presence-status")).toHaveText(status === "offline" ? "Offline" : "Online");
    expect((await page.locator("#introduction").boundingBox())!.height).toBe(initial);
  }
});
