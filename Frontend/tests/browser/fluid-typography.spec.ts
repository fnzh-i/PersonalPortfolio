import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.route('**/api/github',route=>route.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',route=>route.fulfill({status:503,json:{}}));await page.routeWebSocket('wss://api.lanyard.rest/socket',socket=>void socket.close());});
test('masked upward entrance settles to native text and does not replay on scroll',async({page})=>{
 await page.goto('/');await page.evaluate(()=>document.fonts.ready);await page.reload();
 const title=page.locator('.hero h1');await expect(title).toHaveAttribute('data-fluid-state','playing');
 await expect(title.locator('.fluid-layer')).toHaveAttribute('aria-hidden','true');
 expect(await title.locator('.fluid-viewport').first().evaluate(n=>getComputedStyle(n).maskImage)).toContain('linear-gradient');
 await expect(title).not.toHaveAttribute('data-fluid-active','');await expect(title.locator('.fluid-layer')).toHaveCount(0);
 const heading=page.locator('#selected-work h2');await heading.scrollIntoViewIfNeeded();await expect(heading).toHaveAttribute('data-fluid-state','settled');
 await title.scrollIntoViewIfNeeded();await heading.scrollIntoViewIfNeeded();await expect(heading.locator('.fluid-layer')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Built. Shipped. In use.',exact:true})).toHaveCount(1);
});
test('all lab targets settle exactly; updates decrease, interrupt and respect reduced motion',async({page})=>{
 await page.goto('/__fluid');await page.getByLabel('Duration',{exact:true}).fill('400');
 for(const value of [0,2,8,10,20,45,133,671,1195,9999,10000,100000,.01,3.33,18.14,35.96,99.99,100,-12.5]){
  await page.getByLabel('Number',{exact:true}).fill(String(value));await expect(page.locator('.activity-stats dd').nth(1).locator('.fluid-source')).toHaveText(value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
 }
 await page.getByLabel('Number',{exact:true}).fill('35.96');await expect(page.locator('.activity-stats [data-fluid-active]')).toHaveCount(0);
 await page.getByRole('button',{name:'Replace text',exact:true}).click();await expect(page.locator('h2 .fluid-layer')).toHaveCount(1);await expect(page.locator('h2 .fluid-layer')).toHaveCount(0);
 await page.getByLabel('Number',{exact:true}).fill('9999');await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('[data-fluid-active]')).toHaveCount(0);
 await page.getByLabel('Number',{exact:true}).fill('2');await expect(page.locator('.activity-stats dd').first()).toHaveText('2');
});
test('native typography, geometry, accents and line wrapping survive wrappers at mobile and desktop',async({page})=>{
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const difference=await page.evaluate(()=>{
   const properties=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign','textTransform','color'] as const;
   const before=[...document.querySelectorAll<HTMLElement>('.fluid-root')].map(root=>{const source=root.querySelector(':scope > .fluid-source')!;const range=document.createRange();range.selectNodeContents(source);const style=getComputedStyle(root);return{root,rect:root.getBoundingClientRect().toJSON(),lines:[...range.getClientRects()].map(r=>r.toJSON()),style:properties.map(p=>style[p])};});
   for(const{root}of before){const source=root.querySelector(':scope > .fluid-source')!;source.replaceWith(...source.childNodes);root.classList.remove('fluid-root');}
   return before.filter(({root,rect,lines,style})=>{const range=document.createRange();range.selectNodeContents(root);return JSON.stringify(rect)!==JSON.stringify(root.getBoundingClientRect().toJSON())||JSON.stringify(lines)!==JSON.stringify([...range.getClientRects()].map(r=>r.toJSON()))||JSON.stringify(style)!==JSON.stringify(properties.map(p=>getComputedStyle(root)[p]));}).map(({root})=>root.outerHTML.slice(0,160));
  });expect(difference).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
test('route entrances and persistent controls remain usable; resize settles without clipping',async({page})=>{
 await page.goto('/__fluid');await page.getByRole('button',{name:'Replay',exact:true}).click();await page.setViewportSize({width:390,height:844});await expect(page.locator('[data-fluid-active]')).toHaveCount(0);
 await page.setViewportSize({width:1440,height:900});await page.locator('.desktop-nav a[href="/skills"]').click();await expect(page.locator('.page-heading h1')).toContainText('Ideas into working systems');await expect(page.locator('.page-heading h1 .fluid-layer')).toHaveCount(0);
});
test('large name animates while role and description stay static',async({page})=>{
 await page.goto('/');await page.evaluate(()=>document.fonts.ready);await page.reload();
 await expect(page.locator('.hero h1')).toHaveAttribute('data-fluid-state','playing');
 await expect(page.locator('.hero-role')).not.toHaveClass(/fluid-root/);await expect(page.locator('.hero-description')).not.toHaveClass(/fluid-root/);
 await expect(page.locator('.hero-role')).toHaveText('FULL STACK SOFTWARE ENGINEER');await expect(page.locator('.hero h1 .accent').first()).toHaveText('.');
});
test('a decreasing interrupted number retains extra columns, bounded reels and a continuous presentation value',async({page})=>{
 await page.goto('/__fluid');await page.evaluate(()=>document.fonts.ready);await page.getByLabel('Duration',{exact:true}).fill('2400');
 const input=page.getByLabel('Number',{exact:true}),number=page.locator('.activity-stats dd').first();
 await input.fill('9999');await expect(number.locator('.fluid-digit')).toHaveCount(44);
 await page.waitForTimeout(350);
 const before=await number.locator('.fluid-reel').first().evaluate(n=>{const cell=n.firstElementChild!;return {transform:getComputedStyle(n).transform,display:getComputedStyle(n).display,cellTop:cell.getBoundingClientRect().top,reelTop:n.parentElement!.getBoundingClientRect().top};});
 expect(before.display).toBe('block');expect(Math.abs(before.cellTop-before.reelTop)).toBeGreaterThan(1);
 await input.fill('8');await expect(number.locator('.fluid-digit')).toHaveCount(44);
 const after=await number.locator('.fluid-ink > span').first().evaluate(n=>getComputedStyle(n).transform);
 expect(before.transform).not.toBe('none');expect(after).not.toBe('none');
 await input.fill('2');await expect(number.locator('.fluid-layer')).toHaveCount(0);await expect(number).toHaveText('2');
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Replace text',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('every name reel stays inside its line and above the static role',async({page})=>{
 for(const width of [320,390,768,1440,1920]){
  await page.setViewportSize({width,height:1000});await page.goto('/');await page.evaluate(()=>document.fonts.ready);await page.reload();await expect(page.locator('.hero h1')).toHaveAttribute('data-fluid-state','playing');
  const bounds=await page.locator('.hero h1').evaluate(h=>{const bottom=document.querySelector('.hero-role')!.getBoundingClientRect().top;return [...h.querySelectorAll('.fluid-viewport')].map(n=>({bottom:n.getBoundingClientRect().bottom,limit:bottom,height:n.getBoundingClientRect().height,lineHeight:parseFloat(getComputedStyle(h).lineHeight)}));});
  expect(bounds.length).toBeGreaterThan(0);for(const b of bounds){expect(b.bottom).toBeLessThan(b.limit);expect(Math.abs(b.height-b.lineHeight)).toBeLessThan(1);}
 }
});
