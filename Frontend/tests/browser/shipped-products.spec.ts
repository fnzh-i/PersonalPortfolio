import { test, expect } from "@playwright/test";

const viewports = [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1280,800],[1366,768],[1440,900],[1920,1080],[2560,1440]];
for (const theme of ["light", "dark"] as const) {
  test(`${theme}: shipped-product copy, every cover, detail routes and sharing images`, async ({ page }) => {
    await page.route("**/api/github", route => route.fulfill({status:503,json:{}}));
    await page.route("https://api.lanyard.rest/**", route => route.abort());
    await page.routeWebSocket("wss://api.lanyard.rest/socket", socket => { void socket.close(); });
    await page.emulateMedia({colorScheme:theme,reducedMotion:"reduce"});
    for (const [width,height] of viewports) {
      await page.setViewportSize({width,height});
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const section = page.locator("#selected-work");
      await expect(section.getByRole("heading", {name:"Built with intent.",exact:true})).toHaveCount(1);
      await expect(section.getByText("02 / SELECTED WORK",{exact:true})).toBeVisible();
      await expect(section.getByText("Selected products and engineering systems, from public releases to ongoing work.",{exact:true})).toBeVisible();
      await expect(section.getByText("04 PROJECTS. DIFFERENT PURPOSES.",{exact:true})).toBeVisible();
      await expect(section.getByRole("link",{name:"ALL PROJECTS"})).toHaveAttribute("href","/projects");
      await expect(section).not.toContainText("Three builds. Different worlds.");
      for (const [index,id] of ["notchako","notako","fnz-swarm","tbp-ph"].entries()) {
        await page.getByRole("button",{name:new RegExp(`^Select project ${index+1}:`)}).click();
        await section.evaluate(el => el.scrollIntoView({behavior:"instant"}));
        const active=section.locator('.deck-card[data-position="active"]');
        await expect(active).toHaveAttribute("data-project",id);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        if(width>=1024) {
          const bounds=await section.boundingBox();
          expect(bounds!.y+bounds!.height,`${width}×${height} ${id}`).toBeLessThanOrEqual(height+1);
          await expect(section.locator('.deck-navigation')).toBeInViewport({ratio:1});
          await expect(active).toBeInViewport({ratio:1});
        }
        for(const img of await active.locator('img').all()) expect(await img.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth>0)).toBe(true);
        if([390,1280,1440].includes(width) && height!==800) await section.screenshot({path:`../previews/shipped-products/${width}-${height}-${theme}-${id}.png`});
      }
    }
    for(const id of ['notedbro','dolphub']) {
      await page.setViewportSize({width:1440,height:900});
      await page.goto(`/projects/${id}`);
      await expect(page.getByRole('heading',{name:'My contribution',exact:true})).toBeVisible();
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',`https://fnsh.dev/projects/${id}.png`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',`https://fnsh.dev/projects/${id}`);
      await expect(page.locator('.project-overview')).toContainText('Release & availability');
      if(id==='dolphub') await expect(page.getByRole('link',{name:/View repository/})).toHaveAttribute('href','https://github.com/dyeyyyccc/dolphub');
      await page.screenshot({path:`../previews/shipped-products/detail-${id}-${theme}.png`,fullPage:true});
    }
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://fnsh.dev/images/social-preview.png');
  });
}
