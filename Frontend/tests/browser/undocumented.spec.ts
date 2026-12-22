import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.beforeEach(async({page})=>{await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());});
async function open(page:import('@playwright/test').Page){await expect(page.locator('html')).toHaveAttribute('data-undocumented-ready','true');await page.keyboard.press('Backquote');await expect(page.getByRole('dialog')).toBeVisible();}
async function run(page:import('@playwright/test').Page,command:string){await page.getByLabel('Terminal command').fill(command);await page.getByLabel('Terminal command').press('Enter');}
test('keyboard shell, command safety, history, completion, theme, focus and local achievements',async({page})=>{
  const messages:string[]=[];page.on('console',msg=>messages.push(msg.text()));await page.goto('/');const nav=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link').first();await nav.focus();await open(page);
  await expect(page.getByRole('dialog')).toContainText('Professionally engineered. Questionably documented.');
  await run(page,'<img src=x onerror="window.bad=1">');await expect(page.getByRole('region',{name:'Terminal output'})).toContainText('<img');expect(await page.evaluate(()=>Object.hasOwn(window,'bad'))).toBeFalsy();
  await run(page,'projects');await expect(page.getByRole('dialog')).toContainText('FNZ-Swarm');await page.getByLabel('Terminal command').press('ArrowUp');await expect(page.getByLabel('Terminal command')).toHaveValue('projects');
  await page.getByLabel('Terminal command').fill('who');await page.getByLabel('Terminal command').press('Tab');await expect(page.getByLabel('Terminal command')).toHaveValue('whoami ');
  await run(page,'theme dark');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await run(page,'rm -rf /');await expect(page.getByRole('dialog')).toContainText('Absolutely not.');await run(page,'legacy');await expect(page.getByRole('dialog')).toHaveClass(/terminal-retro/);
  await run(page,'theme reset');await expect(page.getByRole('dialog')).not.toHaveClass(/terminal-retro/);await page.keyboard.press('Escape');await expect(nav).toBeFocused();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('fnsh-achievements-v1')!));expect(Object.keys(state.unlocked)).toEqual(expect.arrayContaining(['hello-world','no-mouse-needed','dark-side','professional-overthinker']));
  expect(messages.filter(m=>m.includes("Oh, you're one of those people.")).length).toBe(1);
  await page.reload();await open(page);await expect(page.getByRole('dialog')).toContainText('Welcome back');
});
test('touch discovery, collection, tagline deduplication and confirmed reset',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await page.locator('.hero-portrait-media').scrollIntoViewIfNeeded();await expect(page.getByRole('button',{name:'BIT discoveries'})).toHaveCount(0);await expect(page.locator('.bit-companion .bit-button')).toBeVisible();await page.locator('.bit-companion .bit-button').focus();for(let i=0;i<2;i++)await page.keyboard.press('Enter');await expect(page.getByRole('button',{name:'BIT discoveries'})).toHaveCount(0);await page.keyboard.press('Enter');await page.getByRole('button',{name:'BIT discoveries'}).click();await page.getByRole('button',{name:'Shell',exact:true}).click();
  await run(page,'achievements');await expect(page.getByRole('dialog')).toContainText('Undocumented Achievements');await expect(page.getByRole('dialog')).toContainText('01 / 08');await expect(page.locator('.footer-tagline')).toBeHidden();
  await page.getByRole('button',{name:'Reset progress',exact:true}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('01 / 08');
  await page.getByRole('button',{name:'Reset progress',exact:true}).click();await page.getByRole('button',{name:'Confirm reset',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('00 / 08');
  await page.getByRole('button',{name:'BIT release notes'}).click();await expect(page.getByRole('dialog')).toContainText('Existential questions remain unresolved.');
});
test('typing does not activate shortcut and Konami unlock works without overriding navigation',async({page})=>{
  await page.goto('/');await page.evaluate(()=>{const i=document.createElement('input');i.id='test-input';document.body.append(i);i.focus();});await page.keyboard.press('Backquote');await expect(page.getByRole('dialog')).toHaveCount(0);await page.locator('#test-input').evaluate(e=>e.remove());
  for(const key of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'])await page.keyboard.press(key);
  await open(page);await run(page,'theme retro');await expect(page.getByRole('dialog')).toHaveClass(/terminal-retro/);
});
test('meaningful project routes, footer, manual appearance, GitHub intent and five accessible BIT activations',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const bit=page.locator('.bit-companion .bit-button');await expect(bit).toBeVisible();await bit.focus();for(let i=0;i<5;i++)await page.keyboard.press('Enter');
  await expect.poll(async()=>page.evaluate(()=>!!JSON.parse(localStorage.getItem('fnsh-achievements-v1')!).unlocked['personal-space'])).toBeTruthy();
  for(const id of ['notchako','notako','fnz-swarm','tbp-ph']){await open(page);await run(page,'open '+id);await expect(page).toHaveURL(new RegExp('/projects/'+id));}
  await open(page);await run(page,'open contact');await expect(page).toHaveURL(/#contact/);await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await expect.poll(async()=>page.evaluate(()=>!!JSON.parse(localStorage.getItem('fnsh-achievements-v1')!).unlocked['read-everything'])).toBeTruthy();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('fnsh-achievements-v1')!));expect(state.unlocked['shipped-happens']).toBeTruthy();
});
test('contact first action stays local, mail action explicit, clipboard readback and failure fallback',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);await page.goto('/#contact');await page.getByRole('button',{name:'Initialize collaboration()'}).click();await expect(page.locator('.collaboration')).toContainText('Connection established.');await expect(page.getByRole('link',{name:'Send an email',exact:false})).toHaveAttribute('href','mailto:fanshi.dev@gmail.com');await expect(page).toHaveURL(/#contact/);
  await page.getByRole('button',{name:'Copy email',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Copied. The first move is yours.'})).toBeVisible();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('fanshi.dev@gmail.com');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));await page.getByRole('button',{name:'Copy email',exact:true}).click();await expect(page.locator('.copy-result')).toContainText('Copy unavailable.');
});
for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]])test(`hidden interfaces remain contained at ${width}x${height}`,async({page})=>{
  await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce',colorScheme:width%2?'dark':'light'});await page.goto('/');await open(page);const dialog=page.getByRole('dialog');const box=await dialog.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);expect(box!.y+box!.height).toBeLessThanOrEqual(height);
  await run(page,'help');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const accessibility=await new AxeBuilder({page}).include('dialog').analyze();expect(accessibility.violations).toEqual([]);
});
test('404 recovery, noindex and source comment are available',async({page,request})=>{
  await page.goto('/missing-on-purpose');await expect(page.getByText('FN.SH / UNEXPECTED EXCEPTION')).toBeVisible();await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);await page.getByRole('link',{name:'RETURN TO REALITY'}).click();await expect(page).toHaveURL('/');
  const source=await (await request.get('/')).text();expect(source).toContain('You inspected the source.');
});
test('system dark does not count; manual dark and outbound GitHub intent do count',async({page})=>{
  await page.route('https://github.com/fnzh-i',r=>r.fulfill({status:200,body:'GitHub profile test destination'}));await page.emulateMedia({colorScheme:'dark'});await page.goto('/');await expect(page.locator('html')).toHaveAttribute('data-undocumented-ready','true');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fnsh-achievements-v1')??'{}').unlocked?.['dark-side'])).toBeFalsy();
  await page.getByLabel('Appearance',{exact:true}).selectOption('dark');
  await page.locator('.contact-links a[href="https://github.com/fnzh-i"]').evaluate(a=>a.setAttribute('target','_blank'));
  const popup=page.waitForEvent('popup');await page.locator('.contact-links a[href="https://github.com/fnzh-i"]').click();const external=await popup;await external.close();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('fnsh-achievements-v1')!));expect(state.unlocked['dark-side']).toBeTruthy();expect(state.unlocked['source-curious']).toBeTruthy();
});
test('dialogue placement respects protected content, typing, overlays and underlying emotional recovery',async({page})=>{
  await page.setViewportSize({width:1920,height:1080});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');await page.waitForTimeout(650);
  await page.evaluate(async()=>{const {emit}=await import('/src/app/features/undocumented/events.ts');const original=Math.random;try{Math.random=()=>0;emit({type:'dialogue',trigger:'click',force:true,rarity:'common'});}finally{Math.random=original;}});
  const bubble=page.locator('.bit-dialogue');await expect(bubble).toBeVisible();
  const safe=await page.evaluate(async()=>{const {scanSpatialMap}=await import('/src/app/components/mascot/spatial/scanner.ts');const r=document.querySelector('.bit-dialogue')!.getBoundingClientRect();const map=scanSpatialMap();return {hits:map.hard.filter(o=>r.x<o.x+o.width&&r.right>o.x&&r.y<o.y+o.height&&r.bottom>o.y).length,contained:r.x>=map.viewport.x&&r.right<=map.viewport.x+map.viewport.width&&r.y>=map.viewport.y&&r.bottom<=map.viewport.y+map.viewport.height};});expect(safe.hits).toBe(0);expect(safe.contained).toBeTruthy();
  await open(page);await expect(bubble).toBeHidden();await page.keyboard.press('Escape');
  await page.evaluate(()=>{const input=document.createElement('input');input.id='typing-test';document.body.append(input);input.focus();});
  await page.evaluate(async()=>{const {emit}=await import('/src/app/features/undocumented/events.ts');emit({type:'dialogue',trigger:'offline',force:true,rarity:'common'});});await expect(bubble).toBeHidden();
});

test('three presses unlock options, which hide when pointer leaves BIT',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await page.locator('.hero-portrait-media').scrollIntoViewIfNeeded();
  const bit=page.locator('.bit-companion .bit-button'),options=page.locator('.bit-discovery-toggle');await expect(bit).toBeVisible();
  await bit.click();await bit.click();await expect(options).toHaveCount(0);await bit.click();await expect(options).toBeVisible();
  await page.mouse.move(5,5);await expect(options).toHaveCSS('opacity','0');await bit.hover();await expect(options).toHaveCSS('opacity','1');
  await page.mouse.move(5,5);await expect(options).toHaveCSS('opacity','0');await bit.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');await expect(options).toHaveCSS('opacity','1');await page.keyboard.press('Tab');await expect(options).toBeFocused();
});
