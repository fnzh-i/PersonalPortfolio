import { test, expect, type Page, type WebSocketRoute } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { rawPresence, settings, TEST_ID } from "../fixtures/lanyard";
const api = `https://api.lanyard.rest/v1/users/${TEST_ID}`;
async function mockPresence(page: Page, initial = rawPresence()) {
  const sockets: WebSocketRoute[] = [];
  const control = { connect: true, failRest: false, initial, requests: 0 };
  await page.route(api, (route) => {
    control.requests++;
    return route.fulfill(
      control.failRest
        ? { status: 429, json: { success: false } }
        : { json: { success: true, data: control.initial } },
    );
  });
  await page.route("https://i.scdn.co/**", (route) => route.abort());
  await page.routeWebSocket("wss://api.lanyard.rest/socket", (socket) => {
    sockets.push(socket);
    socket.onMessage((message) => {
      const data = JSON.parse(String(message));
      if (data.op === 2) {
        expect(data.d).toEqual({ subscribe_to_id: TEST_ID });
        if (control.connect)
          socket.send(
            JSON.stringify({ op: 0, t: "INIT_STATE", d: control.initial }),
          );
      }
    });
    socket.send(JSON.stringify({ op: 1, d: { heartbeat_interval: 30000 } }));
  });
  return {
    sockets,
    control,
    update: (data: ReturnType<typeof rawPresence>) =>
      sockets
        .at(-1)!
        .send(JSON.stringify({ op: 0, t: "PRESENCE_UPDATE", d: data })),
  };
}

test("presence sits below FIG. 01 and updates status, custom text, activities, devices, Spotify and timers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1400 });
  const mock = await mockPresence(page);
  await page.goto("/");
  const panel = page.locator(".live-presence");
  await expect(
    panel.getByText("Live connection", { exact: true }),
  ).toBeVisible();
  const figure = await page.locator(".hero-portrait").boundingBox();
  const box = await panel.boundingBox();
  expect(box!.y).toBeGreaterThan(figure!.y + figure!.height);
  const columns = await panel
    .locator(".presence-body > div")
    .evaluateAll((items) =>
      items.map((item) => {
        const { x, y, width } = item.getBoundingClientRect();
        return { x, y, width };
      }),
    );
  expect(columns).toHaveLength(3);
  expect(columns[1].x).toBeGreaterThan(columns[0].x + columns[0].width);
  expect(columns[2].x).toBeGreaterThan(columns[1].x + columns[1].width);
  expect(columns[1].y).toBe(columns[0].y);
  expect(columns[2].y).toBe(columns[0].y);
  expect(box!.height).toBeLessThan(340);
  await expect(
    panel.getByText("Test Account (fixture)", { exact: false }),
  ).toBeVisible();
  await expect(
    panel.getByText("Editing example.tsx", { exact: true }),
  ).toBeVisible();
  await expect(
    panel.getByText("Workspace: Public demo fixture", { exact: true }),
  ).toBeVisible();
  await expect(panel.getByText("Desktop / Web", { exact: true })).toBeVisible();
  await expect(panel.locator(".presence-custom")).toContainText(
    "Building thoughtful things (fixture)",
  );
  await expect(
    panel.getByText("A synthetic song (fixture)", { exact: false }),
  ).toBeVisible();
  expect(mock.sockets.length).toBe(1); // React Strict Mode reuses the one connection.
  await panel.scrollIntoViewIfNeeded();
  const timer = panel.locator(".presence-time").first();
  const before = await timer.textContent();
  await expect
    .poll(() => timer.textContent(), { timeout: 4000 })
    .not.toBe(before);
  const changed = rawPresence();
  changed.spotify.song = "A different synthetic song (fixture)";
  mock.update(changed);
  await expect(
    panel.getByText("A different synthetic song (fixture)", { exact: false }),
  ).toBeVisible();
  for (const [status, label] of [
    ["idle", "Idle"],
    ["dnd", "Do Not Disturb"],
    ["offline", "Offline"],
    ["online", "Online"],
  ] as const) {
    mock.update(rawPresence(status));
    await expect(panel.locator(".presence-status")).toHaveText(label);
  }
  const ended = rawPresence();
  ended.spotify.timestamps = {
    start: Date.now() - 60000,
    end: Date.now() - 5000,
  };
  mock.update(ended);
  await expect(
    panel.getByText("Playback window ended.", { exact: false }),
  ).toBeVisible();
  await expect(
    panel.getByText("A synthetic song (fixture)", { exact: false }),
  ).toHaveCount(0);
});

test("WebSocket failure uses REST and network recovery avoids misleading live activity", async ({
  page,
  context,
}) => {
  const mock = await mockPresence(page);
  await page.goto("/");
  const panel = page.locator(".live-presence");
  await expect(
    panel.getByText("Live connection", { exact: true }),
  ).toBeVisible();
  mock.control.connect = false;
  await mock.sockets[0].close({ code: 1011, reason: "fixture failure" });
  await expect(
    panel.getByText("REST fallback · 45s updates", { exact: true }),
  ).toBeVisible();
  mock.control.failRest = true;
  await expect.poll(() => mock.sockets.length).toBeGreaterThan(1);
  await mock.sockets.at(-1)!.close({ code: 1011, reason: "fixture failure" });
  await expect(panel.getByText(/last known data/)).toBeVisible();
  await expect(
    panel.getByText("Live activity is unavailable.", { exact: true }),
  ).toBeVisible();
  await expect(
    panel.getByText("A synthetic song (fixture)", { exact: false }),
  ).toHaveCount(0);
  await context.setOffline(true);
  await expect(panel.getByText(/Browser offline/)).toBeVisible();
  mock.control.connect = true;
  mock.control.failRest = false;
  await context.setOffline(false);
  await expect(
    panel.getByText("Live connection", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: /About/ })
    .click();
  await expect(page.locator(".live-presence")).toHaveCount(0);
});

test("compact panel handles long untrusted text at 320px, tablet and desktop in both themes", async ({
  page,
}) => {
  test.setTimeout(90000);
  const data = rawPresence();
  data.discord_user.global_name = "Long display name ".repeat(15);
  data.activities[0].state =
    '<img src=x onerror="window.injected=true">' + "long_status_".repeat(35);
  data.activities[1].details = "Long activity details ".repeat(30);
  data.activities[1].state = "Workspace: " + "long-workspace-".repeat(30);
  data.spotify.song = "Long song title ".repeat(30);
  data.spotify.album = "Long album ".repeat(40);
  await mockPresence(page, data);
  for (const [width, height] of [
    [320, 568],
    [768, 1024],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await expect(
        page
          .locator(".live-presence")
          .getByText("Live connection", { exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(await page.evaluate(() => "injected" in window)).toBe(false);
      const result = await new AxeBuilder({ page })
        .include(".live-presence")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations).toEqual([]);
    }
  }
});

test("missing or disabled configuration makes no Discord requests and leaves the portfolio usable", async ({
  page,
}) => {
  let requests = 0;
  await page.route(api, (route) => {
    requests++;
    return route.abort();
  });
  for (const enabled of [true, false]) {
    await page.route("**/src/app/config/presence.ts*", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `export const PRESENCE_CONFIG = ${JSON.stringify({ ...settings, userId: "", enabled })};`,
      }),
    );
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    if (enabled)
      await expect(
        page.getByText("Account not configured", { exact: true }),
      ).toBeVisible();
    else await expect(page.locator(".live-presence")).toHaveCount(0);
    expect(requests).toBe(0);
    await page.unroute("**/src/app/config/presence.ts*");
  }
});

test("capture clearly identified synthetic feature states", async ({
  page,
}) => {
  const mock = await mockPresence(page);
  await page.setViewportSize({ width: 1440, height: 1400 });
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/");
    const panel = page.locator(".live-presence");
    await expect(
      panel.getByText("Live connection", { exact: true }),
    ).toBeVisible();
    await panel.screenshot({
      path: `../previews/presence-fixture-desktop-${theme}.png`,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    const panel = page.locator(".live-presence");
    await expect(
      panel.getByText("Live connection", { exact: true }),
    ).toBeVisible();
    await panel.screenshot({
      path: `../previews/presence-fixture-mobile-${theme}.png`,
    });
  }
  mock.update(rawPresence("offline"));
  await expect(page.locator(".presence-status")).toHaveText("Offline");
  await page
    .locator(".live-presence")
    .screenshot({ path: "../previews/presence-fixture-offline.png" });
});

test('all eight display controls can hide their fields without publishing activity text', async ({ page }) => {
  await mockPresence(page);
  const hidden = { ...settings, showStatus: false, showApplication: false, showActivityDetails: false, showWorkspace: false, showElapsedTime: false, showCustomStatus: false, showSpotify: false, showDevices: false };
  await page.route('**/src/app/config/presence.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `export const PRESENCE_CONFIG = ${JSON.stringify(hidden)};` }));
  await page.goto('/'); const panel = page.locator('.live-presence');
  await expect(panel.getByText('Live connection', { exact: true })).toBeVisible();
  await expect(panel.locator('.presence-status, .presence-devices, .presence-custom, .presence-block, .presence-time')).toHaveCount(0);
  await expect(panel).not.toContainText('Public demo fixture');
  await expect(panel).not.toContainText('example.tsx');
  await expect(panel).not.toContainText('synthetic song');
});
