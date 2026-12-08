import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH});const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
await page.goto(process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174');await page.waitForSelector('html[data-undocumented-ready="true"]');await page.locator('.hero-portrait-media').scrollIntoViewIfNeeded();const bit=page.locator('.bit-companion .bit-button');await bit.waitFor({state:'visible'});
const box=await bit.boundingBox();const clip={x:Math.max(0,box.x-40),y:Math.max(0,box.y-40),width:180,height:180};
await bit.click();await bit.click();await page.screenshot({animations:'disabled',path:'../previews/undocumented-features/bit-after-two-presses.png',clip});
await bit.click();await page.getByRole('button',{name:'BIT discoveries'}).waitFor({state:'visible'});await page.screenshot({animations:'disabled',path:'../previews/undocumented-features/bit-after-three-presses-hovered.png',clip});
await page.mouse.move(5,5);await page.waitForTimeout(200);await page.screenshot({animations:'disabled',path:'../previews/undocumented-features/bit-pointer-left.png',clip});
await browser.close();console.log('Captured hidden after two, visible after three on hover, hidden after pointer exit.');
