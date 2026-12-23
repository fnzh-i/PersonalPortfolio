import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.beforeEach(async({page})=>{
  await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));
  await page.route('https://api.lanyard.rest/**',r=>r.abort());
  await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
const contact=(page:import('@playwright/test').Page)=>page.locator('#contact');
const bit=(page:import('@playwright/test').Page)=>page.locator('.bit-companion');
for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  for(const theme of ['light','dark'] as const)test(`contact matches the approved compact composition at ${width}×${height} ${theme}`,async({page})=>{
    await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce',colorScheme:theme});await page.goto('/#contact');
    const section=contact(page),anchor=section.locator('[data-bit-anchor="contact-final"]');
    await expect(section.getByRole('heading',{name:/LET’S BUILD\s+SOMETHING/i})).toHaveCount(1);
    await expect(section.getByText("Let's build something.",{exact:true})).toHaveCount(0);
    await expect(section.getByText('Currently accepting projects, opportunities, and interesting problems.')).toHaveCount(0);
    await expect(section.getByRole('button',{name:'Initialize collaboration()'})).toBeVisible();
    await expect(section.getByRole('button',{name:'Copy email'})).toBeVisible();
    await expect(section.locator('.contact-links a')).toHaveCount(3);
    await expect(anchor).toHaveCount(1);
    await anchor.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(bit(page)).toHaveAttribute('data-placement','contact-final');
    await expect(bit(page)).toHaveAttribute('data-travel','resting');
    // The anchor is already logically committed after /#contact. An explicit
    // scroll into its center changes viewport geometry; wait for the actual
    // settled sample before checking the fresh full collision envelope.
    await expect(bit(page)).toHaveAttribute('data-scroll-state','settled');
    await expect(bit(page)).toBeVisible();
    const measured=await page.evaluate(async()=>{
      const {scanSpatialMap}=await import('/src/app/components/mascot/spatial/scanner.ts');
      const {envelope,safe}=await import('/src/app/components/mascot/spatial/geometry.ts');
      const rect=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect();
      const b=rect('.bit-companion'),a=rect('[data-bit-anchor="contact-final"]'),h=rect('.contact-title'),arrow=rect('.contact-arrow'),links=rect('.contact-links'),section=rect('#contact');
      const s=scanSpatialMap(),point={x:b.left,y:b.top};
      return {size:b.width,x:b.left+b.width/2,anchorX:a.left+a.width/2,headingRight:h.right,arrowLeft:arrow.left,linksBottom:links.bottom,sectionBottom:section.bottom,viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,fit:safe(point,b.width,s.viewport,[...s.hard,...s.restricted]),envelope:envelope(point,b.width)};
    });
    expect(measured.scrollWidth).toBeLessThanOrEqual(width);
    expect(measured.fit).toBeTruthy();
    expect(Math.abs(measured.x-measured.anchorX)).toBeLessThanOrEqual(12);
    if(width>=1440){expect(measured.size).toBeGreaterThanOrEqual(176);expect(measured.x).toBeGreaterThan(measured.headingRight);expect(measured.x).toBeLessThan(measured.arrowLeft);expect(measured.sectionBottom-measured.linksBottom).toBeLessThanOrEqual(55);}
    else if(width>=768)expect(measured.size).toBeGreaterThanOrEqual(96);
    else expect(measured.size).toBeGreaterThanOrEqual(80);
    expect((await new AxeBuilder({page}).include('#contact').analyze()).violations).toEqual([]);
  });
}
test('normal movement grows only at contact, returns to ordinary size, and keeps the guide and action usable',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);await page.setViewportSize({width:1440,height:900});await page.goto('/');
  await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(bit(page)).toHaveAttribute('data-placement','selected-work-home');await expect(bit(page)).toHaveAttribute('data-travel','resting');
  expect((await bit(page).boundingBox())!.width).toBe(80);
  await contact(page).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(bit(page)).toHaveAttribute('data-placement','contact-final');await expect(bit(page)).toHaveAttribute('data-travel','resting');await expect.poll(async()=> (await bit(page).boundingBox())?.width??0).toBeGreaterThanOrEqual(176);
  await contact(page).getByRole('button',{name:'Initialize collaboration()'}).click();
  await expect(contact(page).getByText(/Connection established/)).toBeVisible();
  await expect(contact(page).getByRole('link',{name:'Send an email',exact:false})).toHaveAttribute('href','mailto:fanshi.dev@gmail.com');
  await contact(page).getByRole('button',{name:'Copy email'}).click();
  await expect(contact(page).getByRole('status').filter({hasText:'Copied. The first move is yours.'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe('fanshi.dev@gmail.com');
  await expect(bit(page)).toHaveAttribute('data-travel','resting');
  await bit(page).getByRole('button',{name:'Ask BIT about this section'}).click();
  await expect(page.getByRole('dialog',{name:'BIT / Your portfolio guide'}).getByRole('status')).toContainText('Thanks for stopping by!');
  await page.keyboard.press('Escape');
  await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.locator('#main-content').focus({preventScroll:true});
  await expect(bit(page)).toHaveAttribute('data-placement','selected-work-home');await expect(bit(page)).toHaveAttribute('data-travel','resting');await expect.poll(async()=> (await bit(page).boundingBox())?.width??0).toBe(80);
});

for(const [width,height] of [[1440,900],[390,844]])test(`automatic contact farewell is visible and collision-safe at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});
  // Disable incidental RNG dialogue, not the deterministic guide or motion.
  await page.addInitScript(()=>{Math.random=()=>.9;});
  await page.goto('/#contact');
  await expect(bit(page)).toHaveAttribute('data-placement','contact-final');
  const bubble=page.locator('.bit-dialogue[data-speech-kind="guide"]');
  await expect(bubble).toHaveText('Thanks for stopping by!',{timeout:10000});
  await expect(bubble).toBeVisible();
  const safe=await page.evaluate(async()=>{
    const {scanSpatialMap}=await import('/src/app/components/mascot/spatial/scanner.ts');
    const r=document.querySelector('.bit-dialogue')!.getBoundingClientRect(),map=scanSpatialMap(),v=map.viewport;
    return r.x>=v.x&&r.y>=v.y&&r.right<=v.x+v.width&&r.bottom<=v.y+v.height&&[...map.hard,...map.restricted].every(o=>!(r.x<o.x+o.width&&r.right>o.x&&r.y<o.y+o.height&&r.bottom>o.y));
  });
  expect(safe).toBeTruthy();
  await page.screenshot({path:`/tmp/fnsh-contact-farewell-${width}.png`});
});
