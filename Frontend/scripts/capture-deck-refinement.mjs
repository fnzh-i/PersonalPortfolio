import { chromium } from 'playwright';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
const destination = resolve('../previews/deck-refinement');
await mkdir(destination, { recursive: true });
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
try {
  for (const [name, width, height, touch] of [['desktop', 1440, 1000, false], ['laptop', 1280, 800, false], ['tablet', 768, 1024, true], ['mobile', 390, 844, true]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch,
      recordVideo: ['desktop', 'mobile'].includes(name) ? { dir: destination, size: { width, height } } : undefined });
    const page = await context.newPage();
    await page.route('**/api/github', route => route.fulfill({ status: 503, json: {} }));
    await page.route('https://api.lanyard.rest/**', route => route.fulfill({ status: 503, json: {} }));
    await page.routeWebSocket('wss://api.lanyard.rest/socket', socket => { void socket.close(); });
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.goto(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5173');
      await page.locator('#selected-work').scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#selected-work img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
      await page.waitForTimeout(500);
      await page.locator('#selected-work').screenshot({ path: `${destination}/${name}-${colorScheme}.png`, style: '.site-header, .skip-link, .scroll-rail { visibility: hidden !important; }' });
    }
    if (name === 'desktop' || name === 'mobile') {
      const active = page.locator('.deck-card[data-position="active"]');
      const session = touch ? await context.newCDPSession(page) : null;
      for (const dx of [-130, 130, -30]) {
        const box = await active.locator('.project-visual').boundingBox();
        const x = box.x + box.width / 2, y = box.y + 75;
        if (session) await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        else { await page.mouse.move(x, y); await page.waitForTimeout(400); await page.mouse.down(); }
        for (let step = 1; step <= 12; step++) {
          if (session) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * step / 12, y }] });
          else await page.mouse.move(x + dx * step / 12, y);
          await page.waitForTimeout(25);
          if (step === 6 && dx === -130) await page.screenshot({ path: `${destination}/${name}-dragging.png` });
        }
        await page.waitForTimeout(150); // The final short gesture demonstrates slow snap-back.
        if (session) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        else await page.mouse.up();
        await page.waitForTimeout(700);
      }
      if (session) await session.detach();
    }
    const video = page.video();
    await context.close();
    if (video) await rename(await video.path(), `${destination}/${name}-interaction.webm`);
  }
} finally { await browser.close(); }
