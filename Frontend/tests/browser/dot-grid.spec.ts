import { test, expect, type Page } from '@playwright/test';

async function sample(page: Page, x = 9, y = 405) {
  return page.locator('.reactive-dot-grid').evaluate((element, [x, y]) => {
    const c = element as HTMLCanvasElement;
    const dpr = c.width / c.clientWidth;
    return [...c.getContext('2d')!.getImageData(Math.round(x*dpr), Math.round(y*dpr), 1, 1).data];
  }, [x, y]);
}
async function paints(page: Page) {
  return page.evaluate(() => (window as unknown as { gridPaints: number }).gridPaints);
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/github', r => r.fulfill({ status: 503, json: {} }));
  await page.route('https://api.lanyard.rest/**', r => r.abort());
  await page.routeWebSocket('wss://api.lanyard.rest/socket', s => s.close());
  await page.addInitScript(() => {
    const w = window as unknown as { gridPaints: number; gridDurations: number[]; gridFrames: number[]; detachedPaints: number; watchDetached: boolean };
    w.gridPaints = 0; w.gridDurations = []; w.gridFrames = []; w.detachedPaints = 0;
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => raf(time => {
      const start = performance.now();
      callback(time);
      if (callback.name === 'draw') w.gridFrames.push(performance.now() - start);
    });
    for (const name of ['fillRect', 'drawImage', 'clearRect'] as const) {
      const original = CanvasRenderingContext2D.prototype[name];
      // Instrument browser canvas work without adding production diagnostics.
      (CanvasRenderingContext2D.prototype[name] as unknown) = function(this: CanvasRenderingContext2D, ...args: unknown[]) {
        const start = performance.now();
        const result = Reflect.apply(original, this, args);
        if (this.canvas.classList.contains('reactive-dot-grid')) {
          w.gridPaints++;
          if (w.watchDetached && !this.canvas.isConnected) w.detachedPaints++;
          w.gridDurations.push(performance.now() - start);
        }
        return result;
      };
    }
  });
});

test('proximity pixels, restoration, fade, stationary idle, scroll and persistent route layer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const grid = page.locator('.reactive-dot-grid');
  await expect(grid).toHaveCount(1);
  await expect(grid).toHaveAttribute('aria-hidden', 'true');
  await expect(grid).toHaveCSS('pointer-events', 'none');
  const resting = await sample(page);
  await page.screenshot({path:'../previews/reactive-dot-grid/desktop-resting.png'});
  expect(resting[3]).toBeGreaterThan(0);
  const initialPaints = await paints(page);
  await page.waitForTimeout(250);
  expect(await paints(page)).toBe(initialPaints);
  await page.mouse.move(9, 405);
  await page.waitForTimeout(1100);
  const center = await sample(page);
  await page.screenshot({path:'../previews/reactive-dot-grid/desktop-proximity.png'});
  const near = await sample(page, 81, 405);
  const edge = await sample(page, 171, 405);
  expect(center[2]).toBeGreaterThan(center[0]);
  expect(center[3]).toBeGreaterThan(near[3]);
  expect(near[3]).toBeGreaterThan(edge[3]);
  expect(await sample(page, 243, 405)).toEqual(resting);
  // The expanded square stays centered and increases coverage at its edge.
  expect((await sample(page, 8, 405))[3]).toBeGreaterThan(0);
  const idle = await paints(page);
  await page.waitForTimeout(250);
  expect(await paints(page)).toBe(idle);
  await page.evaluate(() => scrollTo({ top: 350, behavior: 'instant' }));
  await page.waitForTimeout(100);
  // Document-anchored rows shift by scroll modulo spacing while cursor stays aligned.
  expect((await sample(page,9,397))[3]).toBeGreaterThan(100);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(100);
  expect(await sample(page)).toEqual(center);
  await page.mouse.move(492, 396, { steps: 20 });
  await page.waitForTimeout(1100);
  expect(await sample(page)).toEqual(resting);
  await page.mouse.move(9, 405);
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerout', { relatedTarget: null })));
  await page.waitForTimeout(100);
  const fading = await sample(page);
  expect(fading[3]).toBeLessThan(center[3]);
  expect(fading[3]).toBeGreaterThan(resting[3]);
  await page.waitForTimeout(250);
  expect(await sample(page)).toEqual(resting);
  await page.screenshot({path:'../previews/reactive-dot-grid/desktop-faded.png'});
  const ended = await paints(page);
  await page.waitForTimeout(200);
  expect(await paints(page)).toBe(ended);
  await grid.evaluate(el => { (el as HTMLElement).dataset.original = 'yes'; });
  await page.getByRole('link', { name: /About/i }).first().click();
  await expect(page).toHaveURL(/\/about/);
  await expect(grid).toHaveAttribute('data-original', 'yes');
  await expect(page.getByText('EVERT MATTHEW MATIAS / MAKATI, PH')).toBeVisible();
  console.log('Verified zero canvas draws during initial, active-stationary and faded idle windows.');
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: viewport matrix and interaction previews`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'no-preference' });
    for (const [width, height] of [[320,568],[390,844],[768,1024],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await expect(page.locator('.reactive-dot-grid')).toHaveJSProperty('width', width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator('#introduction')).toContainText('MAKATI, PH / 14.56° N, 121.02° E');
      await page.evaluate(() => document.fonts.ready);
      if (width >= 1024) {
        const hero = await page.locator('#introduction').boundingBox();
        expect(hero!.y + hero!.height).toBeLessThanOrEqual(height + 1);
      }
      if (width === 1440) {
        await page.mouse.move(36, 300);
        await page.waitForTimeout(1100);
        await page.screenshot({ path: `../previews/reactive-dot-grid/desktop-${theme}-active.png` });
        await page.locator('#selected-work').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
        await page.screenshot({ path: `../previews/reactive-dot-grid/work-${theme}.png` });
        await page.locator('#contact').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
        await page.screenshot({ path: `../previews/reactive-dot-grid/contact-${theme}.png` });
      }
    }
  });
}

test('system/manual themes, reduced motion, visibility and resizing restore a static grid', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const light = await sample(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => sample(page)).not.toEqual(light);
  await page.getByRole('combobox').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await sample(page)).toEqual(light);
  await page.mouse.move(9,405);
  await page.waitForTimeout(1000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => sample(page)).toEqual(light);
  await page.mouse.move(81,405);
  const stopped = await paints(page);
  await page.waitForTimeout(300);
  expect(await paints(page)).toBe(stopped);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.mouse.move(9,405);
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await sample(page)).toEqual(light);
  const hidden = await paints(page);
  await page.waitForTimeout(300);
  expect(await paints(page)).toBe(hidden);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.mouse.move(27,405);
  await page.waitForTimeout(1000);
  expect((await sample(page,27,405))[3]).toBeGreaterThan(light[3]);
  await page.setViewportSize({width:1366,height:768});
  await expect(page.locator('.reactive-dot-grid')).toHaveJSProperty('width',1366);
  await expect(page.locator('.reactive-dot-grid')).toHaveCount(1);
});

test('touch mobile is static in both themes; hybrid mouse capability activates locally', async ({ browser }) => {
  const context = await browser.newContext({ viewport: {width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:3 });
  const page = await context.newPage();
  for (const theme of ['light','dark'] as const) {
    await page.emulateMedia({colorScheme:theme});
    await page.goto('/');
    await expect(page.locator('.reactive-dot-grid')).toHaveJSProperty('width',780);
    const rest = await sample(page);
    await page.touchscreen.tap(9,405);
    await page.waitForTimeout(400);
    expect(await sample(page)).toEqual(rest);
    await page.screenshot({path:`../previews/reactive-dot-grid/mobile-${theme}-static.png`,scale:'css'});
  }
  // Emulate a connected fine pointer on the same touch-capable device.
  await page.addInitScript(() => {
    const original = matchMedia.bind(window);
    window.matchMedia = query => {
      const result = original(query);
      if (query.includes('any-pointer')) Object.defineProperty(result, 'matches', {value:true});
      return result;
    };
  });
  await page.setViewportSize({width:768,height:1024});
  await page.reload();
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove', {pointerType:'mouse',clientX:9,clientY:405})));
  await page.waitForTimeout(1100);
  expect((await sample(page))[3]).toBeGreaterThan(100);
  await context.close();
});

test('edge mask hides the center; burst movement stays bounded and idle; unmount cleans up', async ({page}) => {
  await page.setViewportSize({width:2560,height:1440});
  await page.goto('/');
  await expect(page.locator('.reactive-dot-grid')).toHaveCSS('mask-image', /.*30%.*70%.*/);
  await page.mouse.move(24,300);
  await page.waitForTimeout(1000);
  for (let i=0;i<30;i++) await page.mouse.move(i%2 ? 48 : 2510,300+i*16);
  await page.waitForTimeout(1100);
  const idle = await paints(page);
  await page.waitForTimeout(300);
  expect(await paints(page)).toBe(idle);
  const timings = await page.evaluate(() => {
    const frames = (window as unknown as {gridFrames:number[]}).gridFrames.slice().sort((a,b)=>a-b);
    return {count:frames.length, medianMs:frames[Math.floor(frames.length*.5)], p95Ms:frames[Math.floor(frames.length*.95)], maxMs:frames.at(-1)};
  });
  console.log('Grid frame JavaScript duration at 2560×1440, DPR1:',timings);
  expect(timings.count).toBeGreaterThan(10);
  await page.evaluate(async () => {
    const componentPath = '/src/app/components/effects/ReactiveDotGrid.tsx';
    const reactPath = '/node_modules/.vite/deps/react.js';
    const domPath = '/node_modules/.vite/deps/react-dom_client.js';
    const [{default:Grid}, reactModule, domModule] = await Promise.all([import(componentPath),import(reactPath),import(domPath)]);
    const React = reactModule.default ?? reactModule;
    const {createRoot} = domModule.default ?? domModule;
    const host = document.createElement('div'); document.body.append(host);
    const root = createRoot(host);
    root.render(React.createElement(React.StrictMode, null, React.createElement(Grid)));
    (window as unknown as {unmountGrid:()=>void}).unmountGrid = () => {root.unmount();host.remove();};
  });
  await expect(page.locator('.reactive-dot-grid')).toHaveCount(2);
  await page.mouse.move(36,300);
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const w = window as unknown as {unmountGrid:()=>void;watchDetached:boolean};
    w.unmountGrid(); w.watchDetached = true;
  });
  await expect(page.locator('.reactive-dot-grid')).toHaveCount(1);
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole('combobox').selectOption('dark');
  await page.mouse.move(84,300);
  await page.waitForTimeout(1100);
  expect(await page.evaluate(() => (window as unknown as {detachedPaints:number}).detachedPaints)).toBe(0);
});
