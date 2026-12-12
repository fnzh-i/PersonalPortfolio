import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  for (const theme of ["light", "dark"] as const) {
    test(`Native Apple capability: ${width}px ${theme}`, async ({ page }) => {
      await page.route("**/api/github", route => route.fulfill({ status: 503, json: {} }));
      await page.route("https://api.lanyard.rest/**", route => route.abort());
      await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => socket.close());
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme });
      for (const route of ["/", "/skills"]) {
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const card = page.locator(".capability-grid article").nth(2);
        await card.scrollIntoViewIfNeeded();
        await expect(card.locator(".capability-number")).toHaveText("03↗");
        await expect(card.getByRole("heading")).toHaveText("Native Apple development");
        await expect(card.locator("p")).toHaveText("Building native iOS and macOS applications with thoughtful interfaces, fluid interactions, local-first architecture, and platform-specific distribution.");
        await expect(card.locator(".tool-list li")).toHaveText(["Swift", "SwiftUI", "SwiftData", "AppKit", "iOS", "macOS"]);
        await expect(card).toHaveCSS("border-top-left-radius", "0px");
        const reference = card.getByRole("link", { name: "In practice: Notako ↗" });
        await expect(card.getByRole("link")).toHaveCount(2);
        await expect(reference).toHaveAttribute("href", "/projects/notako");
        await expect(card.getByRole("link", { name: "Notchako ↗" })).toHaveAttribute("href", "/projects/notchako");
        await reference.hover();
        await expect(reference).toHaveCSS("color", await card.locator(".capability-number").evaluate(el => getComputedStyle(el).color));
        expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: `test-results/capabilities/${width}-${theme}-${route === "/" ? "home" : "skills"}.png`, fullPage: true });
        await reference.click();
        await expect(page).toHaveURL(/\/projects\/notako$/);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notako.");
      }
    });
  }
}
