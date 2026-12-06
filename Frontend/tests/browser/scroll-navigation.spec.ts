import { test, expect, type Page, type WebSocketRoute } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { rawPresence } from "../fixtures/lanyard";

const sections = [
  ["introduction", "Introduction"],
  ["live-presence", "Live presence"],
  ["selected-work", "Selected work"],
  ["capabilities", "Capabilities"],
  ["github-activity", "GitHub activity"],
  ["experience", "Experience & education"],
  ["about-me", "About me"],
  ["contact", "Contact"],
];
const sockets = new WeakMap<Page, WebSocketRoute>();
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/github", (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.route("https://api.lanyard.rest/v1/users/*", (route) =>
    route.fulfill({ json: { success: true, data: rawPresence() } }),
  );
  await page.route("https://i.scdn.co/**", (route) => route.abort());
  await page.routeWebSocket("wss://api.lanyard.rest/socket", (socket) => {
    sockets.set(page, socket);
    socket.onMessage((message) => {
      if (JSON.parse(String(message)).op === 2)
        socket.send(
          JSON.stringify({ op: 0, t: "INIT_STATE", d: rawPresence() }),
        );
    });
    socket.send(JSON.stringify({ op: 1, d: { heartbeat_interval: 30000 } }));
  });
});
const rail = (page: Page) =>
  page.getByRole("navigation", { name: "Page sections" });
const current = (page: Page) => rail(page).locator('[aria-current="location"]');
async function ready(page: Page, path = "/") {
  await page.goto(path);
  await expect(rail(page)).toBeVisible();
  await expect(page.locator(".presence-connection")).toHaveText(
    "Live connection",
  );
  await expect(
    page.getByText("The work continues on GitHub.", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test("native scrolling tracks all actual sections downward, upward and at the document bottom", async ({
  page,
}) => {
  await ready(page);
  await expect(rail(page).getByRole("link")).toHaveCount(sections.length);
  await expect(current(page)).toHaveAttribute("href", "/#introduction");
  for (const [id] of [...sections, ...sections.slice().reverse()]) {
    await page
      .locator(`#${id}`)
      .evaluate((element) =>
        element.scrollIntoView({ behavior: "instant", block: "start" }),
      );
    await expect(current(page)).toHaveAttribute("href", `/#${id}`);
  }
  const target = await page
    .locator("#github-activity")
    .evaluate((el) => el.getBoundingClientRect().top + scrollY - 80);
  await page.mouse.wheel(0, target);
  await expect(current(page)).toHaveAttribute("href", "/#github-activity");
  await page.keyboard.press("End");
  await expect(current(page)).toHaveAttribute("href", "/#contact");
  await page.keyboard.press("Home");
  await expect(current(page)).toHaveAttribute("href", "/#introduction");
  expect(new URL(page.url()).hash).toBe(""); // Scrolling doesn't create history entries.
});

test("each marker navigates without reload, respects the header, and retains browser hash history", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => {
    (window as Window & { navigationSentinel?: boolean }).navigationSentinel =
      true;
  });
  for (const [id, label] of sections) {
    await rail(page).getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(current(page)).toHaveAttribute("href", `/#${id}`);
    const headerBottom = await page
      .locator(".site-header")
      .evaluate((el) => el.getBoundingClientRect().bottom);
    const top = await page
      .locator(`#${id}`)
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(
      id === "introduction" ? 0 : headerBottom - 1,
    );
  }
  await page.goBack();
  await expect(current(page)).toHaveAttribute("href", "/#about-me");
  await page.goForward();
  await expect(current(page)).toHaveAttribute("href", "/#contact");
  await page.getByRole("link", { name: "FN.SH home", exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(current(page)).toHaveAttribute("href", "/#introduction");
  expect(new URL(page.url()).hash).toBe("");
  await page
    .getByRole("link", { name: "Skip to content", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
  const mainTop = await page
    .locator("#main-content")
    .evaluate((el) => el.getBoundingClientRect().top);
  const headerBottom = await page
    .locator(".site-header")
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect(mainTop).toBeGreaterThanOrEqual(headerBottom);
  expect(
    await page.evaluate(
      () =>
        (window as Window & { navigationSentinel?: boolean })
          .navigationSentinel,
    ),
  ).toBe(true);
});

test("hover and keyboard previews don't select sections, Escape dismisses labels, and Enter moves focus", async ({
  page,
}) => {
  await ready(page);
  const github = rail(page).getByRole("link", {
    name: "GitHub activity",
    exact: true,
  });
  await github.hover();
  await expect(github.locator(".scroll-rail-label")).toBeVisible();
  await expect(current(page)).toHaveAttribute("href", "/#introduction");
  await github.locator(".scroll-rail-label").hover();
  await expect(github.locator(".scroll-rail-label")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(github.locator(".scroll-rail-label")).toBeHidden();
  const intro = rail(page).getByRole("link", {
    name: "Introduction",
    exact: true,
  });
  await intro.focus();
  await page.keyboard.press("Tab");
  const presence = rail(page).getByRole("link", {
    name: "Live presence",
    exact: true,
  });
  await expect(presence).toBeFocused();
  await expect(presence.locator(".scroll-rail-label")).toBeVisible();
  expect(
    await presence.evaluate((el) => getComputedStyle(el).outlineStyle),
  ).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(page.locator("#live-presence")).toBeFocused();
  await expect(current(page)).toHaveAttribute("href", "/#live-presence");
});

test("direct anchors, route changes, lazy pages, and back/forward clean up the old outline", async ({
  page,
}) => {
  await ready(page, "/#experience");
  await expect(current(page)).toHaveAttribute("href", "/#experience");
  await page
    .getByRole("navigation", { name: "Main navigation", exact: true })
    .getByRole("link", { name: /About/ })
    .click();
  await expect(page.locator("h1")).toContainText("A curious mind");
  await expect(rail(page)).toHaveCount(0);
  await page.goBack();
  await expect(current(page)).toHaveAttribute("href", "/#experience");
  await page.goForward();
  await expect(rail(page)).toHaveCount(0);
  for (const route of [
    "/skills",
    "/stack",
    "/projects",
    "/projects/gltch",
    "/missing-page",
  ]) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await expect(rail(page)).toHaveCount(0);
  }
  await page.goto("/about#contact");
  await expect(page.locator("#contact")).toBeInViewport();
  const top = await page
    .locator("#contact")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(80);
});

test("dynamic registration excludes missing/hidden sections and handles short, tall, and shifting layouts", async ({
  page,
}) => {
  await ready(page);
  await page.locator("#live-presence").evaluate((el) => {
    el.hidden = true;
  });
  await expect(rail(page).getByRole("link")).toHaveCount(7);
  await page.locator("#live-presence").evaluate((el) => {
    el.hidden = false;
  });
  await expect(rail(page).getByRole("link")).toHaveCount(8);
  await page.evaluate(() => {
    for (const [id, height] of [
      ["test-short", "80px"],
      ["test-tall", "3000px"],
    ]) {
      const section = document.createElement("section");
      section.id = id;
      section.dataset.scrollLabel = `Synthetic ${id}`;
      section.style.height = height;
      section.tabIndex = -1;
      document.querySelector("#main-content")!.append(section);
    }
  });
  await expect(rail(page).getByRole("link")).toHaveCount(10);
  for (const id of ["test-short", "test-tall"]) {
    await rail(page)
      .getByRole("link", { name: `Synthetic ${id}`, exact: true })
      .click();
    await expect(current(page)).toHaveAttribute("href", `/#${id}`);
  }
  await page.mouse.wheel(0, 1000);
  await expect(current(page)).toHaveAttribute("href", "/#test-tall");
  await page.evaluate(() => {
    document.documentElement.style.overflowAnchor = "none";
    document.querySelector<HTMLElement>("#introduction")!.style.paddingTop =
      "12000px";
  });
  await expect(current(page)).toHaveAttribute("href", "/#introduction");
  await page.locator("#test-short").evaluate((el) => el.remove());
  await page.locator("#test-tall").evaluate((el) => el.remove());
  await expect(rail(page).getByRole("link")).toHaveCount(8);
});

test("async GitHub and Lanyard layout changes refresh tracking without stale section positions", async ({
  page,
}) => {
  let release!: () => void;
  const responseReady = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/github", async (route) => {
    await responseReady;
    await route
      .fulfill({
        json: {
          username: "fnzh-i",
          fetchedAt: new Date().toISOString(),
          from: "2026-01-01",
          to: "2026-12-06",
          publicRepositories: 4,
          repositoriesAnalyzed: 4,
          languages: [{ name: "TypeScript", repositories: 4 }],
          recentRepositories: [],
          calendarNotice:
            "Synthetic fixture: contribution history unavailable.",
        },
      })
      .catch(() => {});
  });
  await page.goto("/");
  await expect(page.getByText("Loading GitHub activity…")).toBeVisible();
  await expect(rail(page)).toBeVisible();
  release();
  await expect(
    page.getByText("Synthetic fixture: contribution history unavailable."),
  ).toBeVisible();
  const changed = rawPresence();
  changed.activities[1].details = "Synthetic expanded activity details ".repeat(
    10,
  );
  sockets
    .get(page)!
    .send(JSON.stringify({ op: 0, t: "PRESENCE_UPDATE", d: changed }));
  await expect(
    page
      .locator(".presence-item-copy")
      .filter({ hasText: "Synthetic expanded activity" }),
  ).toBeVisible();
  for (const id of ["selected-work", "experience", "github-activity"]) {
    await page
      .locator(`#${id}`)
      .evaluate((el) =>
        el.scrollIntoView({ behavior: "instant", block: "start" }),
      );
    await expect(current(page)).toHaveAttribute("href", `/#${id}`);
  }
});

test("responsive gutter, synchronized themes, reduced motion, dialogs and mobile native scrolling", async ({
  page,
}) => {
  await ready(page);
  for (const width of [320, 390, 768, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 1024) await expect(rail(page)).toBeHidden();
    else {
      await expect(rail(page)).toBeVisible();
      const gap = await page.evaluate(() => {
        const rail = document
          .querySelector(".scroll-rail")!
          .getBoundingClientRect();
        const content = document
          .querySelector("main > .container")!
          .getBoundingClientRect();
        return rail.left - content.right;
      });
      expect(
        gap,
        `${width}px rail must stay outside content`,
      ).toBeGreaterThanOrEqual(0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.mouse.move(0, 0);
  for (const theme of ["light", "dark"] as const) {
    await page
      .getByRole("combobox", { name: "Appearance" })
      .selectOption(theme);
    const style = await current(page)
      .locator(".scroll-rail-line")
      .evaluate((el) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--accent)";
        document.body.append(probe);
        const accent = getComputedStyle(probe).color;
        probe.remove();
        const css = getComputedStyle(el);
        return {
          color: css.backgroundColor,
          accent,
          transition: css.transitionDuration,
          width: parseFloat(css.width),
        };
      });
    expect(style.color).toBe(style.accent);
    expect(style.transition).toBe("0s");
    expect(style.width).toBeGreaterThan(14);
    const result = await new AxeBuilder({ page })
      .include(".scroll-rail")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  }
  await page
    .getByRole("combobox", { name: "Appearance" })
    .selectOption("system");
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  }
  await page.evaluate(() => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = "<button>Close fixture</button>";
    document.body.append(dialog);
    dialog.showModal();
  });
  await expect(rail(page)).toBeHidden();
  await page.evaluate(() => document.querySelector("dialog")!.remove());
  await expect(rail(page)).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 480 });
  await expect(rail(page)).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect(page.locator("#contact")).toBeInViewport();
});

test("disabled presence leaves no marker and a single remaining section hides the rail", async ({
  page,
}) => {
  await page.route("**/src/app/config/presence.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "export const PRESENCE_CONFIG = {enabled:false};",
    }),
  );
  await page.goto("/");
  await expect(rail(page).getByRole("link")).toHaveCount(7);
  await expect(
    rail(page).getByRole("link", { name: "Live presence", exact: true }),
  ).toHaveCount(0);
  await page
    .locator("main [data-scroll-label]")
    .evaluateAll((elements) =>
      elements.forEach((el) => el.removeAttribute("data-scroll-label")),
    );
  await expect(rail(page)).toHaveCount(0);
});

test("Strict Mode and repeated route transitions leave one tracking observer with complete cleanup", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Native = window.ResizeObserver;
    const targets = new Map<ResizeObserver, Set<Element>>();
    window.ResizeObserver = class extends Native {
      constructor(callback: ResizeObserverCallback) {
        super(callback);
        targets.set(this, new Set());
      }
      observe(target: Element, options?: ResizeObserverOptions) {
        targets.get(this)!.add(target);
        super.observe(target, options);
      }
      unobserve(target: Element) {
        targets.get(this)!.delete(target);
        super.unobserve(target);
      }
      disconnect() {
        targets.get(this)!.clear();
        super.disconnect();
      }
    };
    Object.assign(window, {
      railObserverCount: () =>
        [...targets.values()].filter((set) => set.has(document.body)).length,
    });
  });
  await ready(page);
  for (let i = 0; i < 3; i++) {
    expect(
      await page.evaluate(() =>
        (
          window as Window & { railObserverCount: () => number }
        ).railObserverCount(),
      ),
    ).toBe(1);
    await page
      .getByRole("navigation", { name: "Main navigation", exact: true })
      .getByRole("link", { name: /About/ })
      .click();
    await expect(rail(page)).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        (
          window as Window & { railObserverCount: () => number }
        ).railObserverCount(),
      ),
    ).toBe(0);
    await page.getByRole("link", { name: "FN.SH home", exact: true }).click();
    await expect(rail(page)).toBeVisible();
  }
});

test("touch devices retain native panning and get large targets only when the gutter is wide enough", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await context.newPage();
    await page.route("**/api/github", (route) =>
      route.fulfill({ status: 503, json: {} }),
    );
    await page.route("https://api.lanyard.rest/v1/users/*", (route) =>
      route.fulfill({ status: 503, json: {} }),
    );
    await page.routeWebSocket("wss://api.lanyard.rest/socket", (socket) => {
      void socket.close();
    });
    await page.goto("/");
    await expect(page.locator(".scroll-rail")).toHaveCount(1);
    await expect(page.locator(".scroll-rail")).toBeHidden();
    const input = await context.newCDPSession(page);
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 180, y: 700 }],
    });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 180, y: 250 }],
    });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Menu +", exact: true }).tap();
    await page
      .getByRole("navigation", { name: "Mobile navigation", exact: true })
      .getByRole("link", { name: /Let’s talk/ })
      .tap();
    await expect(
      page.getByRole("button", { name: "Menu +", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#contact")).toBeInViewport();
    expect(
      await page
        .locator("#contact")
        .evaluate((el) => el.getBoundingClientRect().top),
    ).toBeGreaterThanOrEqual(73);
    await page.setViewportSize({ width: 1024, height: 1000 });
    await expect(page.locator(".scroll-rail")).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 1000 });
    await expect(rail(page)).toBeVisible();
    const target = rail(page).getByRole("link", {
      name: "Selected work",
      exact: true,
    });
    const box = await target.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await target.tap();
    await expect(current(page)).toHaveAttribute("href", "/#selected-work");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
});

test("smooth navigation remains native and interruptible; capture light/dark desktop and mobile previews", async ({
  page,
}) => {
  await ready(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await rail(page).getByRole("link", { name: "Contact", exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await page.mouse.wheel(0, -300);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight - scrollY,
      ),
    )
    .toBeGreaterThan(100);
  await expect(current(page)).not.toHaveAttribute("href", "/#contact");
  // Repeating the same hash still navigates after the visitor interrupts scrolling.
  await rail(page).getByRole("link", { name: "Contact", exact: true }).click();
  await expect(current(page)).toHaveAttribute("href", "/#contact");
  for (const theme of ["light", "dark"] as const) {
    await page
      .getByRole("combobox", { name: "Appearance" })
      .selectOption(theme);
    await rail(page)
      .getByRole("link", { name: "Introduction", exact: true })
      .click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    const preview = rail(page).getByRole("link", {
      name: "Selected work",
      exact: true,
    });
    await preview.hover();
    await expect(preview.locator(".scroll-rail-label")).toHaveCSS(
      "opacity",
      "1",
    );
    await page.screenshot({
      path: `../previews/scroll-rail-desktop-${theme}.png`,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: `../previews/scroll-rail-mobile-${theme}.png`,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
});
