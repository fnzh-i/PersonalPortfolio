import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { rawPresence } from '../fixtures/lanyard';

test.use({ viewport: { width: 1440, height: 1000 }, video: 'on' });
const sockets = new WeakMap<Page, WebSocketRoute>();
const playing = new WeakMap<Page, boolean>();
test.beforeEach(async ({ page }) => {
  // These scenarios explicitly exercise opt-in from a previously saved mute.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('sound-test-initialized')) {
      localStorage.setItem('fnsh-sound-enabled', 'false');
      sessionStorage.setItem('sound-test-initialized', 'true');
    }
  });
  playing.set(page, false);
  await page.route('**/api/github', route => route.fulfill({ status: 503, json: {} }));
  await page.route('https://api.lanyard.rest/**', route => route.fulfill({ status: 503, json: {} }));
  await page.route('https://i.scdn.co/**', route => route.abort());
  await page.routeWebSocket('wss://api.lanyard.rest/socket', socket => {
    sockets.set(page, socket);
    socket.onMessage(message => {
      if (JSON.parse(String(message)).op === 2) {
        const data = rawPresence(); data.listening_to_spotify = playing.get(page)!;
        socket.send(JSON.stringify({ op: 0, t: 'INIT_STATE', d: data }));
      }
    });
    socket.send(JSON.stringify({ op: 1, d: { heartbeat_interval: 30000 } }));
  });
  await page.addInitScript(() => {
    const metrics = { frames: 0, costs: [] as number[], permissionCalls: 0, sockets: 0, contexts: 0 };
    Object.assign(window, { railMetrics: metrics });
    if (navigator.mediaDevices) for (const method of ['getUserMedia', 'getDisplayMedia']) Object.defineProperty(navigator.mediaDevices, method, { configurable: true, value: () => { metrics.permissionCalls++; throw new Error('Permission API forbidden'); } });
    const Context = window.AudioContext;
    window.AudioContext = class extends Context { constructor(options?: AudioContextOptions) { super(options); metrics.contexts++; } };
    const Socket = window.WebSocket;
    window.WebSocket = class extends Socket { constructor(url: string | URL, protocols?: string | string[]) { super(url, protocols); if (String(url).includes('lanyard')) metrics.sockets++; } };
    const native = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => native(time => {
      const start = performance.now(); callback(time);
      if (callback.name === 'draw') { metrics.frames++; metrics.costs.push(performance.now() - start); }
    });
  });
});
const expansion = (page: Page) => page.locator('.scroll-rail-line').evaluateAll(elements => elements.map(el => Number((el as HTMLElement).style.getPropertyValue('--rail-expansion'))));
async function spotify(page: Page, active: boolean, expired = false) {
  playing.set(page, active);
  const data = rawPresence(); data.listening_to_spotify = active;
  if (expired) data.spotify.timestamps.end = Date.now() - 100;
  sockets.get(page)!.send(JSON.stringify({ op: 0, t: 'PRESENCE_UPDATE', d: data }));
}
async function ready(page: Page) {
  await page.goto('/'); await expect(page.locator('.presence-connection')).toHaveText('Live connection');
  await expect(page.locator('.scroll-rail')).toBeVisible();
}

test('idle is static; successful interface sounds pulse once, respect mute and do not scroll', async ({ page }) => {
  await ready(page);
  await page.waitForTimeout(300);
  const initial = await page.evaluate(() => (window as any).railMetrics.frames);
  await page.waitForTimeout(300); expect(await page.evaluate(() => (window as any).railMetrics.frames)).toBe(initial);
  const before = await page.evaluate(() => scrollY);
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect.poll(async () => Math.max(...await expansion(page))).toBeGreaterThan(0.5);
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  const marker = page.getByRole('link', { name: 'Selected work', exact: true });
  await marker.hover(); await expect.poll(async () => Math.max(...await expansion(page))).toBeGreaterThan(0.5);
  await expect(marker.locator('.scroll-rail-label')).toHaveCSS('opacity', '1');
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  const frames = await page.evaluate(() => (window as any).railMetrics.frames);
  await page.waitForTimeout(300); expect(await page.evaluate(() => (window as any).railMetrics.frames)).toBe(frames);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.getByRole('button', { name: 'Mute interface sounds' }).click();
  await page.mouse.move(0, 0); await marker.hover(); expect(Math.max(...await expansion(page))).toBe(0);
  expect(await page.evaluate(() => (window as any).railMetrics.permissionCalls)).toBe(0);
});

test('real website PCM maps low/high frequencies, expands paint only, and settles on silence', async ({ page }) => {
  // Deterministic website-owned test sounds replace only the sample generator.
  await page.route('**/src/app/config/soundConfig.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `
    export const soundConfig = {profile:'test-tone',masterGain:1,cooldownMs:65,enabledByDefault:false,storageKey:'fnsh-sound-enabled'};
    export function soundPreference(value) { return value === 'true'; }
    export function createBubblePop(rate, sound) { return Float32Array.from({length:rate*2}, (_,i)=>0.3*Math.sin(2*Math.PI*(sound==='press'?220:6000)*i/rate)); }
  ` }));
  await ready(page);
  const geometry = await page.locator('.scroll-rail').boundingBox();
  const before = await page.evaluate(() => scrollY);
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'reactive');
  await page.waitForTimeout(500);
  const low = await expansion(page);
  expect(Math.max(...low)).toBeGreaterThan(3);
  const painted = await page.locator('.scroll-rail-line').evaluateAll(elements => elements.map(el => {
    const line = el as HTMLElement, base = parseFloat(getComputedStyle(line).width), rect = line.getBoundingClientRect(), parent = line.parentElement!.getBoundingClientRect();
    return { expansion: rect.width - base, rightShift: rect.right - (parent.right - (parent.width - base) / 2) };
  }));
  expect(Math.max(...painted.map(line => line.expansion))).toBeGreaterThan(3);
  expect(Math.max(...painted.map(line => Math.abs(line.rightShift)))).toBeLessThan(1);
  expect(await page.locator('.scroll-rail').boundingBox()).toEqual(geometry);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  await page.getByRole('link', { name: 'Selected work', exact: true }).hover();
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'reactive');
  await page.waitForTimeout(500);
  const high = await expansion(page);
  expect(high.indexOf(Math.max(...high))).toBeGreaterThan(low.indexOf(Math.max(...low)));
  await page.getByRole('button', { name: 'Mute interface sounds' }).click();
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  expect(await page.evaluate(() => (window as any).railMetrics.contexts)).toBe(1);
  expect(await page.evaluate(() => (window as any).railMetrics.permissionCalls)).toBe(0);
});

test('Spotify procedural ambient reuses one socket, overlays pulses, preserves navigation and fades out', async ({ page }) => {
  await ready(page); await spotify(page, true);
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await expect.poll(async () => Math.max(...await expansion(page))).toBeGreaterThan(2);
  const a = await expansion(page); await page.waitForTimeout(400); const b = await expansion(page);
  expect(b).not.toEqual(a);
  expect(await page.evaluate(() => (window as any).railMetrics.contexts)).toBe(0);
  await page.screenshot({ path: '../previews/audio-rail/reactive-light.png' });
  await page.getByRole('combobox', { name: 'Appearance' }).selectOption('dark');
  await page.screenshot({ path: '../previews/audio-rail/reactive-dark.png' });
  await page.getByRole('button', { name: 'Enable interface sounds' }).click();
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'pulse');
  await page.getByRole('button', { name: 'Mute interface sounds' }).click();
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await page.getByRole('link', { name: 'Selected work', exact: true }).click();
  await expect(page.locator('.scroll-rail a[aria-current]')).toHaveAttribute('href', '/#selected-work');
  await spotify(page, false);
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'idle');
  const metrics = await page.evaluate(() => (window as any).railMetrics);
  expect(metrics.sockets).toBe(1); expect(metrics.permissionCalls).toBe(0);
  const frames = metrics.frames; await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).railMetrics.frames)).toBe(frames);
  await mkdir('../previews/audio-rail', { recursive: true });
  await writeFile('../previews/audio-rail/performance.json', JSON.stringify(metrics, null, 2));
});

test('expired playback and unavailable Lanyard stop ambient movement', async ({ page }) => {
  await ready(page); await spotify(page, true);
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await spotify(page, true, true); await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  await spotify(page, true); await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  playing.set(page, false); sockets.get(page)!.close();
  await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
});

test('reduced motion, hidden tabs and mobile suspend decoration while retaining navigation', async ({ page }) => {
  await ready(page); await spotify(page, true);
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await expect.poll(async () => Math.max(...await expansion(page))).toBe(0);
  await page.getByRole('link', { name: 'Selected work', exact: true }).click();
  await expect(page.locator('.scroll-rail a[aria-current]')).toHaveAttribute('href', '/#selected-work');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'idle');
  const frames = await page.evaluate(() => (window as any).railMetrics.frames);
  await page.waitForTimeout(300); expect(await page.evaluate(() => (window as any).railMetrics.frames)).toBe(frames);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('.presence-connection')).toHaveText('Live connection');
  await spotify(page, true); await expect(page.locator('.scroll-rail')).toHaveAttribute('data-audio-state', 'ambient');
  await page.setViewportSize({ width: 320, height: 844 }); await expect(page.locator('.scroll-rail')).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => (window as any).railMetrics.permissionCalls)).toBe(0);
});
