import { test, expect } from "@playwright/test";
const expressions=['proud','curious','coding','focused','curious','coding','thinking','happy'];
const ids=['selected-work-home','technical-capabilities-heading','github-heading-right','experience-crowdsource','experience-alphaexplora','experience-fullstack','experience-education','contact-final'];
test.beforeEach(async({page})=>{
  await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
async function show(page:import('@playwright/test').Page,id:string,center=true){
  await page.locator(`[data-bit-anchor="${id}"]`).evaluate((e,center)=>(e.closest('article')??e.closest('section'))!.scrollIntoView({behavior:'instant',block:center?'center':'start'}),center);
}
test('all eight contextual landings are real section-relative slots with the retained Selected Work geometry',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  for(const id of ids){
    const anchor=page.locator(`[data-bit-anchor="${id}"]`);await expect(anchor).toHaveCount(1);await show(page,id);
    const bit=page.locator('.bit-companion');await expect(bit).toHaveAttribute('data-placement',id);await expect(bit).toHaveAttribute('data-holding','false');
    await expect(bit.locator('svg')).toHaveAttribute('data-expression',expressions[ids.indexOf(id)]);
    const a=await anchor.boundingBox(),b=await bit.boundingBox();if(['selected-work-home','technical-capabilities-heading'].includes(id)){expect(b!.x).toBeCloseTo(a!.x+Math.max(4,(a!.width-b!.width)/2),0);expect(b!.y).toBeCloseTo(a!.y+Math.max(4,(a!.height-b!.height)/2),0);}
    expect(b!.x).toBeGreaterThanOrEqual(12);expect(b!.x+b!.width).toBeLessThanOrEqual(1428);
    if(id==='selected-work-home'){expect(b!.width).toBe(80);expect(b!.x).toBe(104);const h=await page.locator('#selected-work h2').boundingBox();expect(h!.x).toBe(232);expect(h!.x-(b!.x+b!.width)).toBeGreaterThanOrEqual(24);expect(h!.x+h!.width).toBeLessThanOrEqual(1428);await expect(page.locator('#selected-work h2')).toHaveText('Built with intent.');}
    if(id==='technical-capabilities-heading'){const h=await page.locator('#capabilities h2').boundingBox();expect(b!.x-h!.x-h!.width).toBeCloseTo(24,0);}
    if(id.startsWith('experience-')){const row=await anchor.locator('..').boundingBox();expect(b!.x).toBeGreaterThanOrEqual(row!.x);expect(b!.x+b!.width).toBeLessThanOrEqual(row!.x+row!.width);expect(b!.y).toBeGreaterThanOrEqual(row!.y);expect(b!.y+b!.height).toBeLessThanOrEqual(row!.y+row!.height);}
  }
  await expect(page.locator('.bit-companion')).toHaveCount(1);await expect(page.locator('.bit-controls,.bit-preferences')).toHaveCount(0);
});
test('mobile equivalents use the same section and do not add rows or clipped characters',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  for(const id of ids){await show(page,id,id.startsWith('experience-'));const bit=page.locator('.bit-companion');await expect(bit).toHaveAttribute('data-requested-placement',id);if(await bit.isHidden()){await expect(bit).toHaveAttribute('data-holding','true');continue;}await expect(bit).toHaveAttribute('data-holding','false');const b=await bit.boundingBox();expect(b!.x).toBeGreaterThanOrEqual(12);expect(b!.x+b!.width).toBeLessThanOrEqual(378);expect(b!.y).toBeGreaterThanOrEqual(84);expect(b!.y+b!.height).toBeLessThanOrEqual(832);expect(id==='selected-work-home'?[64]:id==='contact-final'?[110,96,80,68,60,56,48]:[60,56,48]).toContain(b!.width);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});
test('rapid section skips settle safely, including reversals and unavailable corridors',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');await expect(page.locator('.bit-companion')).toBeVisible();
  await page.evaluate(()=>{
    const samples:unknown[]=[];let running=true;
    const sample=()=>{if(!running)return;const e=document.querySelector<HTMLElement>('.bit-companion')!,b=e.getBoundingClientRect();samples.push({x:b.x,y:b.y,w:b.width,h:b.height,opacity:getComputedStyle(e).opacity,visible:getComputedStyle(e).visibility,phase:e.dataset.jumpPhase,placement:e.dataset.placement});requestAnimationFrame(sample);};
    Object.assign(window,{bitSamples:samples,stopBitSamples:()=>{running=false;}});requestAnimationFrame(sample);
  });
  await show(page,'selected-work-home');await page.waitForTimeout(450);await show(page,'experience-alphaexplora');await page.waitForTimeout(450);await show(page,'technical-capabilities-heading');await page.waitForTimeout(400);await show(page,'contact-final');
  await expect(page.locator('.bit-companion')).toHaveAttribute('data-placement','contact-final');await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
  const samples=await page.evaluate(()=>{(window as unknown as {stopBitSamples:()=>void}).stopBitSamples();return (window as unknown as {bitSamples:{x:number;y:number;w:number;h:number;opacity:string;visible:string;phase:string}[]}).bitSamples;});
  expect(samples.length).toBeGreaterThan(40);expect(samples.some(s=>s.visible==='visible')).toBeTruthy();
  for(const s of samples.filter(s=>s.visible==='visible')){expect(s.x).toBeGreaterThanOrEqual(11.9);expect(s.x+s.w).toBeLessThanOrEqual(1428.1);expect(s.y).toBeGreaterThanOrEqual(91.9);expect(s.y+s.h).toBeLessThanOrEqual(888.1);}
});
test('experience progression works down and up, with contextual reactions and stable boundary behavior',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');const bit=page.locator('.bit-companion');
  for(const id of ['experience-crowdsource','experience-alphaexplora','experience-fullstack','experience-education','experience-fullstack','experience-alphaexplora']){await show(page,id);await expect(bit).toHaveAttribute('data-placement',id);await expect(bit).toHaveAttribute('data-travel','resting');}
  const id=await bit.getAttribute('data-placement');for(const dy of [3,-5,2,-1,1]){await page.mouse.wheel(0,dy);await page.waitForTimeout(40);}await expect(bit).toHaveAttribute('data-placement',id);
});
test('jump lab exposes movement tuning and physically redirects interrupted jumps',async({page})=>{
  await page.setViewportSize({width:1440,height:1100});await page.goto('/__bit');await page.getByLabel('Jump destination').selectOption('contact-final');await page.getByRole('button',{name:'Jump to destination',exact:true}).click();const avatar=page.locator('.bit-jump-avatar');await expect(avatar).toHaveAttribute('data-phase',/observing|anticipating|airborne/);await page.getByRole('button',{name:'Reverse jump',exact:true}).click();await expect(avatar).toHaveAttribute('data-phase','resting');await page.getByLabel('Reduced jump motion', {exact:true}).check();await page.getByRole('button',{name:'Jump to destination',exact:true}).click();await expect(avatar).toHaveAttribute('data-phase','resting');
});
