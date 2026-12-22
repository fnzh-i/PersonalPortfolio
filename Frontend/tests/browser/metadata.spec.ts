import { test, expect } from "@playwright/test";
import { SEO_PAGES, getPageSeo, HOME_TITLE, HOME_DESCRIPTION } from "../../src/app/config/seo";

test("client navigation and history preserve exact route metadata and restore the homepage identity", async ({ page }) => {
  await page.route("**/api/github", route => route.fulfill({ status: 503, json: { error: "Unavailable" } }));
  await page.route("https://api.lanyard.rest/**", route => route.fulfill({ status: 503, json: { success: false } }));
  await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => { void socket.close(); });
  await page.goto("/");
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('h1')).toHaveText(/EVERT\s*MATTHEW\s*MATIAS/);
  await expect(page.locator('.hero-description')).toContainText("native Apple apps");
  await page.getByRole("link", { name: /The person behind it/ }).click();
  await expect(page).toHaveTitle(getPageSeo("/about").title);
  await page.goBack();
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", HOME_DESCRIPTION);
  for (const route of SEO_PAGES) {
    // Same-document navigation: exercises Root's metadata effect without a reload.
    await page.evaluate(path => {
      window.history.pushState({}, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, route.path);
    await expect(page).toHaveTitle(route.title);
    const projectScript = page.locator("#project-structured-data");
    await expect(projectScript).toHaveCount(route.path.startsWith("/projects/") ? 1 : 0);
    if (route.path.startsWith("/projects/")) {
      expect(JSON.parse(await projectScript.textContent() ?? "{}").url).toBe(getPageSeo(route.path).canonical);
    }
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", route.description);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", route.title);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", route.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", getPageSeo(route.path).canonical);
  }
  await page.evaluate(() => { window.history.pushState({}, "", "/removed-page"); window.dispatchEvent(new PopStateEvent("popstate")); });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await page.getByRole("link", { name: /RETURN TO REALITY/ }).click();
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  await expect(page.locator("#project-structured-data")).toHaveCount(0);
  await page.locator('meta[name="robots"]').evaluate(el => { el.setAttribute("data-deployment", "preview"); el.setAttribute("content", "noindex, nofollow"); });
  await page.getByRole("link", { name: /The person behind it/ }).click();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});
