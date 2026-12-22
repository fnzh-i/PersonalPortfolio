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
const sizes = [
  [320, 568],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
];
const routes = [
  "/",
  "/about",
  "/skills",
  "/stack",
  "/projects",
  "/projects/redrum",
  "/projects/mdt_mobile_integration",
  "/projects/gltch",
  "/projects/notako",
  "/projects/huling-piraso",
];
// Synthetic data is used ONLY in automated tests to exercise calendar states.
const fixture = {
  username: "fnzh-i",
  fetchedAt: new Date().toISOString(),
  from: "2026-01-01",
  to: "2026-12-05",
  stale: false,
  publicRepositories: 4,
  repositoriesAnalyzed: 4,
  languages: [{ name: "TypeScript", repositories: 2 }],
  recentRepositories: [
    {
      name: "Test public repository",
      url: "https://github.com/fnzh-i",
      pushedAt: "2026-12-05T00:00:00Z",
    },
  ],
  calendar: {
    totalContributions: 12,
    weeks: Array.from({ length: 49 }, (_, week) => ({
      contributionDays: Array.from({ length: 7 }, (_, weekday) => {
        const date = new Date(Date.UTC(2026, 0, 4 + week * 7 + weekday))
          .toISOString()
          .slice(0, 10);
        return {
          date,
          weekday,
          contributionCount: weekday === 3 ? 1 : 0,
          contributionLevel: weekday === 3 ? "FIRST_QUARTILE" : "NONE",
        };
      }),
    })),
  },
};
test("every route fits all ten requested viewports in both themes", async ({
  page,
}) => {
  test.setTimeout(180000);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("h1")).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const overflow = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth,
          viewport: innerWidth,
        }));
        expect(
          overflow.page,
          `${route}, ${width}px, ${theme}`,
        ).toBeLessThanOrEqual(overflow.viewport);
        const broken = await page
          .locator("img")
          .evaluateAll((images) =>
            images
              .filter((img) => img.complete && img.naturalWidth === 0)
              .map((img) => img.src),
          );
        expect(
          broken.filter(
            (src) => !src.includes("avatars.githubusercontent.com"),
          ),
        ).toEqual([]);
      }
    }
  }
});
test("system changes, manual persistence, returning to system, and unavailable storage", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("combobox", { name: "Appearance" }).selectOption("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/about");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page
    .getByRole("combobox", { name: "Appearance" })
    .selectOption("system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("Unavailable");
      },
    });
  });
  await page.reload();
  await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("combobox", { name: "Appearance" }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
test("mobile navigation supports keyboard dismissal, route selection, and project filters", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu +" });
  await menu.click();
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page
    .locator("#mobile-navigation")
    .getByRole("link", { name: /Projects/ })
    .click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator("#mobile-navigation")).toBeHidden();
  await page.getByRole("button", { name: "Other projects" }).click();
  await expect(page.locator(".project-card")).toHaveCount(10);
  await expect(
    page.getByRole("heading", { name: "Huling Piraso" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "All work" }).click();
  await expect(page.locator(".project-card")).toHaveCount(14);
  await page.getByRole("link", { name: "Explore Redrum" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Redrum");
});
test("activity handles loading and unavailable states without blocking the page", async ({
  page,
}) => {
  await page.route("**/api/github", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ status: 503, json: { error: "Unavailable" } });
  });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByText("Loading GitHub activity…")).toBeVisible();
  await expect(page.getByText("The work continues on GitHub.")).toBeVisible();
  await expect(page.locator(".contribution-cell")).toHaveCount(0);
});
test("calendar supports keyboard and touch selection, local scroll, and restricted data state", async ({
  page,
}) => {
  await page.route("**/api/github", (route) =>
    route.fulfill({ json: fixture }),
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const tiles = page.locator(".contribution-cell");
  await expect(tiles).toHaveCount(343);
  const tileSize = await tiles.first().boundingBox();
  expect(tileSize?.width).toBe(tileSize?.height);
  const tabbable = page.locator('.contribution-cell[tabindex="0"]');
  await tabbable.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".calendar-detail")).toContainText("contribution");
  await tiles.last().click();
  await expect(tiles.last()).toBeFocused();
  const calendar = await page
    .locator(".calendar-scroll")
    .evaluate((element) => ({
      left: element.scrollLeft,
      width: element.clientWidth,
      content: element.scrollWidth,
    }));
  expect(calendar.content).toBeGreaterThan(calendar.width);
  expect(calendar.left).toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.unroute("**/api/github");
  await page.route("**/api/github", (route) =>
    route.fulfill({
      json: {
        ...fixture,
        calendar: null,
        calendarNotice: "Restricted activity is excluded.",
      },
    }),
  );
  await page.reload();
  await expect(
    page.getByText("Restricted activity is excluded."),
  ).toBeVisible();
  await expect(page.locator(".contribution-cell")).toHaveCount(0);
});
test("all pages pass automated WCAG A/AA checks in both themes", async ({
  page,
}) => {
  test.setTimeout(180000);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, `${colorScheme}: ${route}`).toEqual([]);
    }
  }
});
test("capture genuine portfolio previews", async ({ page }) => {
  test.setTimeout(60000);
  for (const item of [
    {
      name: "desktop-light",
      width: 1440,
      height: 1000,
      theme: "light",
      route: "/",
    },
    {
      name: "desktop-dark",
      width: 1440,
      height: 1000,
      theme: "dark",
      route: "/",
    },
    { name: "tablet", width: 768, height: 1024, theme: "light", route: "/" },
    {
      name: "mobile-light",
      width: 390,
      height: 844,
      theme: "light",
      route: "/",
    },
    { name: "mobile-dark", width: 390, height: 844, theme: "dark", route: "/" },
    {
      name: "projects",
      width: 1440,
      height: 1000,
      theme: "light",
      route: "/projects",
    },
    {
      name: "about",
      width: 1440,
      height: 1000,
      theme: "light",
      route: "/about",
    },
  ] as const) {
    await page.setViewportSize({ width: item.width, height: item.height });
    await page.emulateMedia({
      colorScheme: item.theme,
      reducedMotion: "reduce",
    });
    await page.goto(item.route);
    await expect(page.locator("h1")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: `../previews/${item.name}.png`,
      fullPage: true,
    });
    if (item.name === "desktop-light")
      await page
        .locator(".activity-panel")
        .screenshot({ path: "../previews/github-unavailable.png" });
  }
});

test("theme bootstrap works before the application JavaScript runs", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/src/main.tsx*", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.evaluate(() => localStorage.setItem("fnsh-appearance", "light"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("#root")).toBeEmpty();
});

test("contribution days respond to actual touch input", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5173",
  });
  try {
    const page = await context.newPage();
    await page.route("**/api/github", (route) =>
      route.fulfill({ json: fixture }),
    );
    await page.goto("/");
    const tile = page.locator(".contribution-cell").last();
    await tile.tap();
    await expect(page.locator(".calendar-detail")).toContainText(
      (await tile.getAttribute("aria-label")) as string,
    );
  } finally {
    await context.close();
  }
});

test("homepage first render keeps layout shift below the target", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const state = window as typeof window & { fnshLayoutShift: number };
    state.fnshLayoutShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        };
        if (!shift.hadRecentInput) state.fnshLayoutShift += shift.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".activity-unavailable")).toBeVisible();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const shift = await page.evaluate(
    () =>
      (window as typeof window & { fnshLayoutShift: number }).fnshLayoutShift,
  );
  expect(shift).toBeLessThanOrEqual(0.1);
});

test("public-profile calendar labels distinguish aggregate counts from public repositories", async ({ page }) => {
  await page.route("**/api/github", route => route.fulfill({json: {...fixture, contributionVisibility: "public-profile"}}));
  await page.goto("/");
  await expect(page.getByText("Contribution history reflects publicly visible GitHub profile activity", {exact: false})).toBeVisible();
  await expect(page.getByText("PUBLIC ORIGINAL REPOSITORIES", {exact: true})).toBeVisible();
  await expect(page.getByText("Private activity is excluded.", {exact: false})).toHaveCount(0);
});

test("calendar and repository failures have independent UI fallbacks", async ({page})=>{
 await page.route("**/api/github", route=>route.fulfill({json:{...fixture,contributionVisibility:"public-profile",repositoriesAvailable:false,publicRepositories:0,languages:[],recentRepositories:[]}}));
 await page.goto("/");
 await expect(page.locator(".contribution-cell").first()).toBeVisible();
 await expect(page.getByText("Public repository information is temporarily unavailable.")).toBeVisible();
 await expect(page.locator(".activity-extras")).toBeHidden();
 await page.unroute("**/api/github");
 await page.route("**/api/github", route=>route.fulfill({json:{...fixture,calendar:null,calendarNotice:"Public contribution history is temporarily unavailable.",repositoriesAvailable:true}}));
 await page.reload();
 await expect(page.getByText("Public contribution history is temporarily unavailable.",{exact:true})).toBeVisible();
 await expect(page.locator(".activity-extras")).toBeVisible();
});
