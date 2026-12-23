import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // These scenarios explicitly exercise opt-in from a previously saved mute.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('sound-test-initialized')) {
      localStorage.setItem('fnsh-sound-enabled', 'false');
      sessionStorage.setItem('sound-test-initialized', 'true');
    }
  });
  await page.route('**/api/github', route => route.fulfill({ status: 503, json: {} }));
  await page.route('https://api.lanyard.rest/**', route => route.fulfill({ status: 503, json: {} }));
  await page.routeWebSocket('wss://api.lanyard.rest/socket', socket => { void socket.close(); });
  await page.addInitScript(() => {
    const state = window as typeof window & { ticks: number; contexts: number; popDurations: number[]; audioContexts: AudioContext[] };
    state.ticks = 0; state.contexts = 0; state.popDurations = []; state.audioContexts = [];
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor(...args: ConstructorParameters<typeof AudioContext>) { super(...args); state.contexts++; state.audioContexts.push(this); }
      createBufferSource() {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (...args: Parameters<typeof source.start>) => { state.ticks++; if (source.buffer) state.popDurations.push(source.buffer.duration); start(...args); };
        return source;
      }
    };
  });
});

async function ticks(page: import('@playwright/test').Page) {
  return page.evaluate(() => (window as typeof window & { ticks: number }).ticks);
}

test('real audio, dynamic delegation, nested children, exclusions, cooldown and mute', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Enable interface sounds' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).hover();
  expect(await ticks(page)).toBe(0);
  await toggle.click();
  await expect.poll(() => ticks(page)).toBe(1);
  expect(await page.evaluate(() => (window as typeof window & {popDurations: number[]}).popDurations[0])).toBeCloseTo(3616 / 48000, 4);
  await page.evaluate(() => {
    const root = document.createElement('div');
    root.id = 'sound-fixture';
    root.style.cssText = 'position:fixed;top:140px;left:20px;z-index:99999;background:white;display:flex;gap:10px';
    root.innerHTML = `<button id="one"><span aria-hidden="true">First</span><b>Child</b></button><button id="two">Second</button><button disabled>Disabled</button><div data-sound="off"><button>Excluded</button></div><div data-interactive tabindex="0" role="button">Custom</div><span>Decorative</span>`;
    document.body.append(root);
  });
  await page.waitForTimeout(70);
  await page.locator('#one span').hover();
  expect(await ticks(page)).toBe(2);
  await page.locator('#one b').hover();
  expect(await ticks(page)).toBe(2);
  await page.waitForTimeout(70);
  await page.locator('#two').hover();
  expect(await ticks(page)).toBe(3);
  await page.locator('#sound-fixture button:disabled').hover();
  await page.locator('#sound-fixture [data-sound="off"] button').hover();
  await page.locator('#sound-fixture > span').hover();
  expect(await ticks(page)).toBe(3);
  await page.waitForTimeout(70);
  await page.locator('#sound-fixture [data-interactive]').hover();
  await expect.poll(() => ticks(page)).toBe(4);
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('#one')!.focus());
  expect(await ticks(page)).toBe(4);
  await page.waitForTimeout(70);
  await page.keyboard.press('Tab');
  expect(await ticks(page)).toBe(5);
  await page.getByRole('button', { name: 'Mute interface sounds' }).click();
  const mutedCount = await ticks(page);
  await page.locator('#one').hover();
  expect(await ticks(page)).toBe(mutedCount);
  expect(await page.evaluate(() => (window as typeof window & {contexts: number}).contexts)).toBe(1);
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('restored preference waits for activation; storage failure remains usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mute interface sounds' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).hover();
  expect(await ticks(page)).toBe(0);
  expect(await page.evaluate(() => (window as typeof window & {contexts: number}).contexts)).toBe(0);
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw Error('Unavailable'); } }); });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mute interface sounds' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).click();
  await expect.poll(() => ticks(page)).toBe(1);
});

test('touch taps use the press pop without simulated hover feedback', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect.poll(() => ticks(page)).toBe(1);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const home = await page.getByRole('link', { name: 'FN.SH home', exact: true }).boundingBox();
  await page.waitForTimeout(70);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: home!.x + 5, y: home!.y + 5 }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(100);
  expect(await ticks(page)).toBe(2);
  expect(await page.evaluate(() => (window as typeof window & {popDurations: number[]}).popDurations.at(-1))).toBeCloseTo(3616 / 48000, 4);
  await session.detach();
});

test('semantic heatmap and scroll rail targets play; state updates and decorations stay silent', async ({ page }) => {
  await page.unroute('**/api/github');
  await page.route('**/api/github', route => route.fulfill({ json: {
    username: 'fnzh-i', fetchedAt: new Date().toISOString(), from: '2026-01-01', to: '2026-12-06', stale: false,
    publicRepositories: 0, repositoriesAnalyzed: 0, languages: [], recentRepositories: [],
    calendar: { totalContributions: 2, weeks: [{ contributionDays: [
      { date: '2026-12-06', weekday: 0, contributionCount: 2, contributionLevel: 'FIRST_QUARTILE' },
    ] }] },
  } }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect.poll(() => ticks(page)).toBe(1);
  const tile = page.locator('.contribution-cell');
  await tile.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  const before = await ticks(page);
  await tile.hover();
  expect(await ticks(page)).toBe(before + 1);
  await page.mouse.move(600, 200);
  await page.waitForTimeout(80);
  const rail = page.locator('.scroll-rail a, .scroll-rail button').first();
  // The rail uses semantic controls, without component-specific sound handlers.
  await expect(rail).toBeVisible();
  const railCount = await ticks(page);
  await rail.hover();
  expect(await ticks(page)).toBe(railCount + 1);
  await page.mouse.move(600, 200);
  const count = await ticks(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  expect(await ticks(page)).toBe(count);
});

test('content arriving under a stationary pointer is silent; routes and tabs share the preference', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect.poll(() => ticks(page)).toBe(1);
  await page.mouse.move(500, 300);
  await page.waitForTimeout(80);
  const count = await ticks(page);
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.textContent = 'Arriving content';
    button.style.cssText = 'position:fixed;left:480px;top:280px;width:100px;height:70px;z-index:999999';
    document.body.append(button);
  });
  await page.waitForTimeout(150);
  expect(await ticks(page)).toBe(count);
  await page.mouse.move(700, 300);
  await page.mouse.move(500, 300);
  expect(await ticks(page)).toBe(count + 1);
  const other = await context.newPage();
  await other.route('**/api/github', route => route.fulfill({ status: 503, json: {} }));
  await other.goto('/about');
  await expect(other.getByRole('button', { name: 'Mute interface sounds' })).toHaveAttribute('aria-pressed', 'true');
  await other.getByRole('button', { name: 'Mute interface sounds' }).click();
  await expect(page.getByRole('button', { name: 'Enable interface sounds' })).toHaveAttribute('aria-pressed', 'false');
  await other.close();
});

test('project covers tick once on entry; nested actions and dragging stay silent', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect.poll(() => ticks(page)).toBe(1);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#selected-work img').evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await page.locator('.deck-stage').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.mouse.move(5, 120);
  await page.waitForTimeout(100);
  const before = await ticks(page);
  const card = page.locator('.deck-card[data-position="active"]');
  const heading = await card.locator('h3').boundingBox();
  await page.mouse.move(heading!.x + 20, heading!.y + 10);
  await expect.poll(() => ticks(page)).toBe(before + 1);
  await page.waitForTimeout(100);
  // Use the committed active cover, not the old default project order.
  // Keep the exact nested-link hover and drag assertions independent of titles.
  const activeTitle = (await card.locator('h3').innerText()).trim();
  const link = await card.getByRole('link', { name: `View ${activeTitle} project`, exact: true }).boundingBox();
  await page.mouse.move(link!.x + 20, link!.y + 10);
  expect(await ticks(page)).toBe(before + 1);
  const box = await card.locator('.project-visual').boundingBox();
  await page.mouse.move(box!.x + 100, box!.y + 80);
  await page.mouse.down();
  await page.mouse.move(box!.x - 40, box!.y + 80, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(await ticks(page)).toBe(before + 1);
});

test('clicks and keyboard activations use one spacebar pop, separate from hover; exclusions and text entry stay silent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Enable interface sounds'}).click();
  await page.evaluate(() => {
    const fixture = document.createElement('div');
    fixture.id = 'press-fixture';
    fixture.style.cssText = 'position:fixed;top:140px;left:20px;z-index:99999;background:white;display:flex;gap:12px';
    fixture.innerHTML = '<button id="press-button"><span>Press me</span></button><input id="text-entry" aria-label="Text entry"><button disabled>Disabled press</button><div data-sound="off"><button>Excluded press</button></div><a href="/about">Press route</a>';
    document.body.append(fixture);
  });
  const presses = () => page.evaluate(() => (window as typeof window & {popDurations:number[]}).popDurations.filter(duration => duration > 0.07).length - 1);
  const button = page.locator('#press-button');
  await page.waitForTimeout(70);
  await button.hover();
  const hoverCount = await ticks(page);
  await button.locator('span').click();
  await expect.poll(presses).toBe(1);
  expect(await ticks(page)).toBe(hoverCount + 1);
  await page.waitForTimeout(70);
  await button.focus();
  await page.keyboard.press('Enter');
  await expect.poll(presses).toBe(2);
  await page.waitForTimeout(70);
  await page.keyboard.press('Space');
  await expect.poll(presses).toBe(3);
  await page.locator('#text-entry').focus();
  await page.keyboard.type('some text with spaces');
  await page.locator('button:disabled').click({force:true});
  await page.getByRole('button',{name:'Excluded press'}).click();
  await button.evaluate(element => (element as HTMLButtonElement).click());
  expect(await presses()).toBe(3);
  await page.waitForTimeout(70);
  await page.locator("#press-fixture").evaluate(element => element.remove());
  await page.getByRole("link",{name:/The person behind it/}).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect.poll(presses).toBe(4);
});

test('audio restores after visibility, history restore and focus without toggling or replaying sound', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Enable interface sounds'}).click();
  await expect.poll(() => ticks(page)).toBe(1);
  const audioState = () => page.evaluate(() => (window as typeof window & {audioContexts:AudioContext[]}).audioContexts[0].state);
  await page.evaluate(() => {
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(audioState).toBe('suspended');
  await page.evaluate(() => {
    Object.defineProperty(document,'hidden',{configurable:true,value:false});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(audioState).toBe('running');
  expect(await ticks(page)).toBe(1);
  for (const event of ['pageshow','focus']) {
    await page.evaluate(async event => {
      await (window as typeof window & {audioContexts:AudioContext[]}).audioContexts[0].suspend();
      window.dispatchEvent(event === 'pageshow' ? new PageTransitionEvent('pageshow',{persisted:true}) : new Event('focus'));
    },event);
    await expect.poll(audioState).toBe('running');
    expect(await ticks(page)).toBe(1);
  }
  await page.waitForTimeout(70);
  await page.getByRole('link',{name:'FN.SH home',exact:true}).hover();
  await expect.poll(() => ticks(page)).toBe(2);
  await expect(page.getByRole('button',{name:'Mute interface sounds'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Mute interface sounds'}).click();
  await page.evaluate(async () => {
    await (window as typeof window & {audioContexts:AudioContext[]}).audioContexts[0].suspend();
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    window.dispatchEvent(new Event('focus'));
  });
  await expect.poll(audioState).toBe('suspended');
});

test('leaving the document and going back preserves the preference and plays on the first activation without toggling', async ({ page }) => {
  await page.goto('/about');
  await page.getByRole('button',{name:'Enable interface sounds'}).click();
  await page.goto('about:blank');
  await page.goBack();
  await expect(page.getByRole('button',{name:'Mute interface sounds'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('link',{name:'FN.SH home',exact:true}).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => page.evaluate(() => (window as typeof window & {popDurations:number[]}).popDurations.filter(duration => duration > 0.07).length)).toBeGreaterThan(0);
  await expect(page.getByRole('button',{name:'Mute interface sounds'})).toHaveAttribute('aria-pressed','true');
});
