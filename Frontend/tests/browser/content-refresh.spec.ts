import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PROJECTS_DATA } from "../../src/app/components/data/projectsData";

const addedIds = ["fnz-swarm", "tbp-ph", "fnzracer", "yapako", "matako", "thocci"];
const notReleased = new Set(["fnzracer", "yapako", "matako", "thocci"]);
test("new case studies expose their truthful status, readable visuals, and only approved actions", async ({ page }) => {
  test.setTimeout(120000);
  await page.route("**/api/github", route => route.fulfill({ status: 503, json: {} }));
  await page.route("https://api.lanyard.rest/**", route => route.abort());
  await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => { void socket.close(); });
  for (const [width, height] of [[320, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const id of addedIds) {
        const project = PROJECTS_DATA.find(p => p.id === id)!;
        await page.goto(`/projects/${id}`);
        await expect(page.getByRole("heading", { level: 1 })).toContainText(project.title);
        await expect(page.locator('.project-overview .project-status')).toHaveText(project.status);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://fnsh.dev/projects/${id}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${id} ${width} ${colorScheme}`).toBeLessThanOrEqual(width);
        const cover = page.locator('.detail-image img').last();
        await cover.scrollIntoViewIfNeeded();
        await expect.poll(() => cover.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        const structured = JSON.parse(await page.locator('#project-structured-data').textContent() ?? '{}');
        if (notReleased.has(id) || id === 'tbp-ph') {
          for (const k of ['installUrl','downloadUrl','softwareVersion','codeRepository']) expect(structured[k], `${id} ${k}`).toBeUndefined();
          await expect(page.locator('.app-store-badge')).toHaveCount(0);
          await expect(page.getByRole('link', { name: /Get release|Download Direct ZIP/ })).toHaveCount(0);
        }
        if (['fnzracer','yapako','matako'].includes(id)) await expect(page.getByRole('link', { name: /View repository|Visit live site/ })).toHaveCount(0);
        if (id === 'tbp-ph') {
          await expect(page.locator('.project-overview')).toContainText(/not deployed/i);
          await expect(page.getByRole('link',{name:'Visit live site ↗'})).toHaveAttribute('href','https://tbp-ph.vercel.app/');
        }
        if (width === 1440) {
          const a11y = await new AxeBuilder({ page }).include('.container').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
          expect(a11y.violations, `${id} ${colorScheme}`).toEqual([]);
        }
      }
    }
  }
  await page.goto('/projects');
  await expect(page.locator('.project-card')).toHaveCount(14);
  await expect(page.getByText(/ST-PAIR/i)).toHaveCount(0);
  for (const project of PROJECTS_DATA) await expect(page.locator(`.project-${project.id} .project-status`)).toHaveText(project.status);
});
