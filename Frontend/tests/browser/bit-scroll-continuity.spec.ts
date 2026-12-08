import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
for(const [width,height,size] of [[1440,900,80],[390,844,64]])test(`shoulder perch stays exact at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('.hero-portrait-media').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 const bit=page.locator('.bit-companion');await expect(bit).toBeVisible();await expect(bit).toHaveAttribute('data-placement','portrait');await expect(bit).toHaveAttribute('data-navigation-mode','locked');
 await expect(bit).toHaveAttribute('data-holding','false');
 await expect.poll(async()=>{const a=await page.locator('.bit-portrait-anchor').boundingBox(),b=await bit.boundingBox();return Math.abs(b!.x-a!.x-Math.max(4,(a!.width-size)/2));}).toBeLessThan(.1);
 const a=await page.locator('.bit-portrait-anchor').boundingBox(),b=await bit.boundingBox();expect(b!.width).toBe(size);expect(b!.x).toBeCloseTo(a!.x+Math.max(4,(a!.width-size)/2),1);expect(b!.y).toBeCloseTo(a!.y+Math.max(4,(a!.height-size)/2),1);
});
test('scrolling never hides/fades BIT, shows real airborne frames and redirects continuously',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');await expect(page.locator('.bit-companion')).toBeVisible();
 await page.evaluate(()=>{
  const samples:unknown[]=[];let run=true;
  const tick=()=>{if(!run)return;const e=document.querySelector<HTMLElement>('.bit-companion')!,r=e.getBoundingClientRect();samples.push({time:performance.now(),x:r.x,y:r.y,width:r.width,height:r.height,opacity:getComputedStyle(e).opacity,visibility:getComputedStyle(e).visibility,phase:e.dataset.jumpPhase});requestAnimationFrame(tick);};
  Object.assign(window,{continuitySamples:samples,stopContinuity:()=>{run=false;}});tick();
 });
 for(const id of ['selected-work','capabilities','experience','contact','capabilities','selected-work']){
  await page.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.waitForTimeout(360);
 }
 await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
 const samples=await page.evaluate(()=>{(window as unknown as {stopContinuity:()=>void}).stopContinuity();return (window as unknown as {continuitySamples:{time:number;x:number;y:number;width:number;height:number;opacity:string;visibility:string;phase:string}[]}).continuitySamples;});
 expect(samples.length).toBeGreaterThan(100);expect(samples.filter(s=>s.phase==='airborne').length).toBeGreaterThan(25);
 for(const s of samples){expect(s.visibility).toBe('visible');expect(s.opacity).toBe('1');expect(s.x).toBeGreaterThanOrEqual(12);expect(s.y).toBeGreaterThanOrEqual(80);expect(s.x+s.width).toBeLessThanOrEqual(1428);expect(s.y+s.height).toBeLessThanOrEqual(888);}
 // A reset/teleport produces a large one-frame step; actual jumps stay continuous.
 for(let i=1;i<samples.length;i++){if(samples[i].time-samples[i-1].time<40)expect(Math.hypot(samples[i].x-samples[i-1].x,samples[i].y-samples[i-1].y)).toBeLessThan(160);}
});
