import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Keep existing layout/portrait checks independent of live third-party presence.
test.beforeEach(async ({ page }) => {
  await page.route("https://api.lanyard.rest/v1/users/*", (route) =>
    route.fulfill({ status: 503, json: { success: false } }),
  );
  await page.routeWebSocket("wss://api.lanyard.rest/socket", (socket) => {
    void socket.close({ code: 1011, reason: "Presence is tested separately" });
  });
});

test("halftone portrait looks in eight cursor directions and retains the hover pose", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto("/");
  const media = page.locator(".hero-portrait-media");
  await expect(media).toBeVisible();
  await expect(media.locator("img").first()).toHaveAttribute(
    "src",
    "/images/portraits/default.svg",
  );
  await page.evaluate(() => document.fonts.ready);
  const bounds = await media.boundingBox();
  if (!bounds) throw new Error("Portrait did not render");
  const center = {
    x: bounds.x + bounds.width * 0.5,
    y: bounds.y + bounds.height * 0.45,
  };
  const radius = bounds.width * 0.5 + 45;
  for (const [name, x, y] of [
    ["right", 1, 0],
    ["down-right", 1, 1],
    ["down", 0, 1],
    ["down-left", -1, 1],
    ["left", -1, 0],
    ["up-left", -1, -1],
    ["up", 0, -1],
    ["up-right", 1, -1],
  ] as const) {
    await page.mouse.move(center.x + radius * x, center.y + radius * y);
    await expect(media).toHaveAttribute("data-pose", name);
    await expect(media.locator("img").first()).toHaveAttribute(
      "src",
      `/images/portraits/${name}.svg`,
    );
    await expect
      .poll(() =>
        media
          .locator("img")
          .first()
          .evaluate(
            (img) =>
              (img as HTMLImageElement).complete &&
              (img as HTMLImageElement).naturalWidth > 0,
          ),
      )
      .toBe(true);
    const cornerAlpha = await media
      .locator("img")
      .first()
      .evaluate((element) => {
        const image = element as HTMLImageElement;
        const canvas = document.createElement("canvas");
        canvas.width = 768;
        canvas.height = 768;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0, 768, 768);
        return [
          context.getImageData(0, 0, 1, 1).data[3],
          context.getImageData(767, 0, 1, 1).data[3],
        ];
      });
    expect(cornerAlpha).toEqual([0, 0]);
  }
  await media.screenshot({ path: "../previews/halftone-up-right.png" });
  await media.hover();
  await expect(media).toHaveAttribute("data-pose", "default");
  await expect
    .poll(() =>
      page
        .locator(".hero-portrait-hover")
        .evaluate((img) => getComputedStyle(img).opacity),
    )
    .toBe("1");
  await media.screenshot({ path: "../previews/halftone-hover.png" });
  await page.mouse.move(20, center.y);
  await expect(media).toHaveAttribute("data-pose", "left");
  await expect
    .poll(() =>
      page
        .locator(".hero-portrait-hover")
        .evaluate((img) => getComputedStyle(img).opacity),
    )
    .toBe("0");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(media).toHaveAttribute("data-pose", "default");
  await media.screenshot({ path: "../previews/halftone-default.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const accessibility = await new AxeBuilder({ page })
    .include(".hero")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});

test("reduced motion keeps a neutral portrait and supports immediate hover feedback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const media = page.locator(".hero-portrait-media");
  await page.mouse.move(20, 300);
  await expect(media).toHaveAttribute("data-pose", "default");
  await media.hover();
  await expect
    .poll(() =>
      page
        .locator(".hero-portrait-hover")
        .evaluate((img) => getComputedStyle(img).opacity),
    )
    .toBe("1");
  expect(
    await page
      .locator(".hero-portrait-hover")
      .evaluate((img) => getComputedStyle(img).transitionDuration),
  ).toBe("0s");
});

test("touch retains the neutral halftone without downloading directional poses", async ({
  browser, baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await context.newPage();
    const directionalRequests: string[] = [];
    page.on("request", (request) => {
      if (/\/portraits\/(?:up|down|left|right)/.test(request.url()))
        directionalRequests.push(request.url());
    });
    await page.goto("/");
    const media = page.locator(".hero-portrait-media");
    await media.tap();
    await expect(media).toHaveAttribute("data-pose", "default");
    expect(
      await page
        .locator(".hero-portrait-hover")
        .evaluate((img) => getComputedStyle(img).opacity),
    ).toBe("0");
    expect(directionalRequests).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await media.screenshot({ path: "../previews/halftone-mobile.png" });
  } finally {
    await context.close();
  }
});
