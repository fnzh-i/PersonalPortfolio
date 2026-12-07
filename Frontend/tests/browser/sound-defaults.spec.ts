import { test, expect } from '@playwright/test';

test('new visitors start enabled, playback waits for interaction, and saved mute survives reload and sync', async ({ page, context }) => {
  await page.route('**/api/github', route => route.fulfill({ status: 503, json: {} }));
  await page.route('https://api.lanyard.rest/**', route => route.fulfill({ status: 503, json: {} }));
  await page.routeWebSocket('wss://api.lanyard.rest/socket', socket => { void socket.close(); });
  await page.addInitScript(() => {
    let contexts = 0, plays = 0;
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor(options?: AudioContextOptions) { super(options); contexts++; }
      createBufferSource() {
        const source = super.createBufferSource(), start = source.start.bind(source);
        source.start = (...args: Parameters<typeof source.start>) => { plays++; start(...args); };
        return source;
      }
    };
    Object.assign(window, { soundCounts: () => ({ contexts, plays }) });
  });
  await page.goto('/');
  const mute = page.getByRole('button', { name: 'Mute interface sounds' });
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).hover();
  expect(await page.evaluate(() => (window as any).soundCounts())).toEqual({ contexts: 0, plays: 0 });
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).soundCounts().plays)).toBeGreaterThan(0);
  await mute.click();
  await expect(page.getByRole('button', { name: 'Enable interface sounds' })).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Enable interface sounds' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'FN.SH home', exact: true }).click();
  expect(await page.evaluate(() => (window as any).soundCounts().plays)).toBe(0);
  const other = await context.newPage();
  try {
    await other.goto('/');
    await expect(other.getByRole('button', { name: 'Enable interface sounds' })).toHaveAttribute('aria-pressed', 'false');
    await other.evaluate(() => localStorage.removeItem('fnsh-sound-enabled'));
    await expect(mute).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => (window as any).soundCounts().plays)).toBe(0);
    await other.evaluate(() => localStorage.setItem('fnsh-sound-enabled', 'false'));
    await expect(page.getByRole('button', { name: 'Enable interface sounds' })).toHaveAttribute('aria-pressed', 'false');
  } finally { await other.close(); }
});
