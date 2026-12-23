import {test,expect} from '@playwright/test';
const viewports=[[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]];
const ids=['selected-work-home','technical-capabilities-heading','github-heading-right','experience-crowdsource','experience-alphaexplora','experience-fullstack','experience-education','contact-final'];
test.beforeEach(async({page})=>{
 await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
for(const [width,height] of viewports)test(`ASN validates real geometry at ${width} × ${height}`,async({page})=>{
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/?bit-spatial');
 await page.evaluate(()=>{document.addEventListener('bit:spatial-debug',e=>{(window as unknown as {spatial:unknown}).spatial=(e as CustomEvent).detail;});});
 const results=[];
 for(const id of ids){
  await page.locator(`[data-bit-anchor="${id}"]`).evaluate(e=>(e.closest('article')??e.closest('section'))!.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForTimeout(350);await page.evaluate(()=>document.dispatchEvent(new Event('bit:spatial-refresh')));await page.waitForTimeout(120);
  const state=await page.evaluate(async()=>{
   const e=document.querySelector<HTMLElement>('.bit-companion')!,b=e.getBoundingClientRect(),d=(window as unknown as {spatial:{map:{hard:{x:number;y:number;width:number;height:number}[];viewport:{x:number;y:number;width:number;height:number}};selected:unknown;mode:string;duration:number}}).spatial;
   const {envelope:bitEnvelope}=await import('/src/app/components/mascot/spatial/geometry.ts');const visible=getComputedStyle(e).visibility==='visible',envelope=bitEnvelope({x:b.x,y:b.y},b.width),v=d.map.viewport;
   const hits=d.map.hard.filter(o=>envelope.x<o.x+o.width&&envelope.x+envelope.width>o.x&&envelope.y<o.y+o.height&&envelope.y+envelope.height>o.y);
   return {visible,hits,placement:e.dataset.placement,holding:e.dataset.holding==='true',mode:d.mode,size:b.width,selected:!!d.selected,duration:d.duration,contained:envelope.x>=v.x&&envelope.y>=v.y&&envelope.x+envelope.width<=v.x+v.width+.1&&envelope.y+envelope.height<=v.y+v.height+.1};
  });results.push({id,...state});
  if(state.visible){expect(state.hits).toEqual([]);expect(state.contained).toBeTruthy();expect(state.selected).toBeTruthy();}
  if(id==='selected-work-home'&&state.visible&&!state.holding){expect(state.placement).toBe(id);expect(state.mode).toBe('locked');const a=await page.locator(`[data-bit-anchor="${id}"]`).boundingBox(),b=await page.locator('.bit-companion').boundingBox();expect(b!.x).toBeCloseTo(a!.x+Math.max(4,(a!.width-b!.width)/2),1);}
 }
 expect(results.filter(r=>r.visible).length).toBeGreaterThanOrEqual(3);await expect(page.locator('.bit-companion')).toHaveCount(1);
 await test.info().attach('spatial-results',{body:JSON.stringify(results,null,2),contentType:'application/json'});
});
test('unsafe preferred anchor discovers alternatives; restricted section hides; modal suspends and closes safely',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/?bit-spatial');
 await page.locator('#capabilities').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));const bit=page.locator('.bit-companion');await expect(bit).toBeVisible();
 await page.locator('[data-bit-anchor="technical-capabilities-heading"]').evaluate(e=>{const obstacle=document.createElement('div');obstacle.dataset.bitObstacle='hard';obstacle.style.cssText='position:absolute;inset:-8px;background:transparent';e.append(obstacle);});
 await expect(bit).toBeVisible();await page.waitForTimeout(300);
 const a=await page.locator('[data-bit-anchor="technical-capabilities-heading"]').boundingBox(),b=await bit.boundingBox();expect(Math.hypot(b!.x-a!.x,b!.y-a!.y)).toBeGreaterThan(40);
 await page.locator('#capabilities').evaluate(e=>e.setAttribute('data-bit-restricted','true'));await expect(bit).toBeHidden();
 await page.locator('#capabilities').evaluate(e=>e.removeAttribute('data-bit-restricted'));await expect(bit).toBeVisible();
 await page.locator('#capabilities').evaluate(e=>{const d=document.createElement('dialog');d.textContent='Test overlay';e.append(d);d.showModal();});await expect(bit).toBeHidden();
 await page.locator('dialog').evaluate(e=>(e as HTMLDialogElement).close());await expect(bit).toBeVisible();
});
test('rapid scrolling, font scaling and orientation retain one safe companion without moving focus',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/?bit-spatial');
 await page.locator('nav[aria-label="Main navigation"] a').first().focus();
 const focus=await page.evaluate(()=>document.activeElement?.textContent);
 for(const id of ['experience','capabilities','contact','selected-work']){await page.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.waitForTimeout(90);}
 await page.waitForTimeout(400);await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
 expect(await page.evaluate(()=>document.activeElement?.textContent)).toBe(focus);
 await page.addStyleTag({content:'html {font-size:125%}'});await page.setViewportSize({width:768,height:1024});await page.waitForTimeout(400);
 await expect(page.locator('.bit-companion')).toHaveCount(1);await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
});

test('accepted real-page trajectory stays clear at every animation frame and interruption settles',async({page})=>{
 await page.setViewportSize({width:1920,height:1080});await page.goto('/?bit-spatial');
 await page.evaluate(()=>{document.addEventListener('bit:spatial-debug',e=>{(window as unknown as {spatial:unknown}).spatial=(e as CustomEvent).detail;});});
 await page.locator('[data-bit-anchor="experience-crowdsource"]').evaluate(e=>e.closest('article')!.scrollIntoView({block:'center',behavior:'instant'}));await expect(page.locator('.bit-companion')).toHaveAttribute('data-placement','experience-crowdsource');await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
 const choices=await page.evaluate(()=>{
  const d=(window as unknown as {spatial:{candidates:{point:{x:number;y:number};size:number}[]}}).spatial,e=document.querySelector('.bit-companion')!.getBoundingClientRect();
  return d.candidates.map((c,i)=>({i,distance:Math.hypot(c.point.x-e.x,c.point.y-e.y)})).filter(c=>c.distance>24).sort((a,b)=>a.distance-b.distance).slice(0,40);
 });
 let accepted=false;
 for(const candidate of choices){
  await page.evaluate(i=>document.dispatchEvent(new CustomEvent('bit:spatial-select',{detail:i})),candidate.i);await page.waitForTimeout(90);
  if(await page.locator('.bit-companion').getAttribute('data-path-validated')==='true'){accepted=true;break;}
 }
 expect(accepted).toBeTruthy();
 const samples=await page.evaluate(()=>new Promise<{phase:string;hits:number}[]>(resolve=>{
  const result:{phase:string;hits:number}[]=[],start=performance.now();
  const sample=()=>{
   const e=document.querySelector<HTMLElement>('.bit-companion')!,r=e.getBoundingClientRect(),d=(window as unknown as {spatial:{map:{hard:{x:number;y:number;width:number;height:number}[]}}}).spatial;
   const hits=d.map.hard.filter(o=>r.x-4<o.x+o.width&&r.right+4>o.x&&r.y-12<o.y+o.height&&r.bottom+4>o.y).length;
   result.push({phase:e.dataset.jumpPhase!,hits});if(performance.now()-start<1100)requestAnimationFrame(sample);else resolve(result);
  };sample();
 }));
 expect(samples.some(s=>s.phase==='airborne')).toBeTruthy();expect(samples.every(s=>s.hits===0)).toBeTruthy();
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('bit:spatial-select',{detail:0})));await page.waitForTimeout(240);await page.setViewportSize({width:1024,height:768});await page.waitForTimeout(450);await expect(page.locator('.bit-companion')).toHaveAttribute('data-travel','resting');
 await test.info().attach('trajectory-frame-samples',{body:JSON.stringify(samples),contentType:'application/json'});
});

test('visual viewport zoom keeps destination inside visible safe bounds',async({page,browserName})=>{
 test.skip(browserName!=='chromium','CDP visual viewport scaling is Chromium-specific');
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/?bit-spatial');
 await page.evaluate(()=>document.addEventListener('bit:spatial-debug',e=>{(window as unknown as {zoomFrame:unknown}).zoomFrame=(e as CustomEvent).detail;}));
 const session=await page.context().newCDPSession(page);await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.25});
 await page.locator('#capabilities').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.waitForTimeout(350);
 const result=await page.evaluate(()=>{const e=document.querySelector('.bit-companion')!,b=e.getBoundingClientRect(),d=(window as unknown as {zoomFrame:{map:{viewport:{x:number;y:number;width:number;height:number}}}}).zoomFrame,v=d.map.viewport;return {visible:getComputedStyle(e).visibility==='visible',within:b.x-4>=v.x&&b.y-12>=v.y&&b.right+4<=v.x+v.width&&b.bottom+4<=v.y+v.height,scale:visualViewport!.scale};});
 expect(result.scale).toBe(1.25);expect(result.visible).toBeTruthy();expect(result.within).toBeTruthy();
});

test('open mobile menu suspends placement until it closes',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await page.locator('.hero-portrait-media').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));const bit=page.locator('.bit-companion');await expect(bit).toBeVisible();
 await page.getByRole('button',{name:'Menu +',exact:true}).click();await expect(bit).toBeHidden();
 await page.getByRole('button',{name:'Close −',exact:true}).click();await expect(bit).toBeVisible();await expect(bit).toHaveAttribute('data-travel','resting');
});

test('text scanning protects Contact ink outside main, including wrapped lines',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/?bit-spatial');
 await page.evaluate(()=>document.addEventListener('bit:spatial-debug',e=>{(window as unknown as {contactFrame:unknown}).contactFrame=(e as CustomEvent).detail;}));
 await page.locator('#contact').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.waitForTimeout(300);await page.evaluate(()=>document.dispatchEvent(new Event('bit:spatial-refresh')));await page.waitForTimeout(100);
 const lines=await page.evaluate(()=>{
  const heading=document.querySelector('#contact')!,walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),hard=(window as unknown as {contactFrame:{map:{hard:{x:number;y:number;width:number;height:number}[]}}}).contactFrame.map.hard;let n:Node|null;const results:boolean[]=[];
  while((n=walker.nextNode())){if(!n.textContent?.trim())continue;const range=document.createRange();range.selectNodeContents(n);for(const r of range.getClientRects())if(r.width&&r.height&&r.bottom>80&&r.top<innerHeight)results.push(hard.some(o=>o.x<=r.left&&o.y<=r.top&&o.x+o.width>=r.right&&o.y+o.height>=r.bottom));}
  return results;
 });expect(lines.length).toBeGreaterThan(0);expect(lines.every(Boolean)).toBeTruthy();
});
