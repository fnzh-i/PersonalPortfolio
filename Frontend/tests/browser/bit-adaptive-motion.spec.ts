import { test, expect } from '@playwright/test';

test.beforeEach(async ({page})=>{
  await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));
  await page.route('https://api.lanyard.rest/**',r=>r.abort());
  await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});

test('a validated holding perch stays still during a fast episode and a low-speed sample cannot end it',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');
  await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  const bit=page.locator('.bit-companion');
  await expect(bit).toHaveAttribute('data-placement','selected-work-home');
  await expect(bit).toHaveAttribute('data-travel','resting');
  await page.waitForTimeout(300);
  const before=await bit.boundingBox();
  const publish=async(fast:boolean,settled:boolean)=>page.evaluate(({fast,settled})=>document.dispatchEvent(new CustomEvent('bit:scroll-state',{detail:{fast,settled,direction:1}})),{fast,settled});
  await publish(true,false);
  await expect(bit).toHaveAttribute('data-holding','true');await expect(bit).toHaveAttribute('data-placement','holding');
  await expect(bit).toHaveAttribute('data-travel','resting');
  const held=await bit.boundingBox();expect(held!.x).toBeCloseTo(before!.x,1);expect(held!.y).toBeCloseTo(before!.y,1);
  await publish(false,false);
  await expect(bit).toHaveAttribute('data-scroll-fast','true');await expect(bit).toHaveAttribute('data-placement','holding');
  await publish(false,true);
  await expect(bit).toHaveAttribute('data-scroll-fast','false');await expect(bit).toHaveAttribute('data-placement','selected-work-home');
  await expect(bit).toHaveAttribute('data-travel','resting');
  const returned=await bit.boundingBox();expect(returned!.x).toBeCloseTo(before!.x,1);expect(returned!.y).toBeCloseTo(before!.y,1);
});

test('secondary route has real semantic placement, and motion preference suppresses outer travel',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.addInitScript(()=>localStorage.setItem('fnsh-achievements-v1',JSON.stringify({version:1,preferences:{animations:false,dialogue:false,notifications:false}})));
  await page.goto('/projects/notchako');
  const bit=page.locator('.bit-companion');
  await expect(bit).toHaveAttribute('data-placement','context:page-heading');
  await expect(bit.locator('svg')).toHaveAttribute('data-motion','reduced');
  await page.evaluate(()=>{
    const node=document.querySelector<HTMLElement>('.bit-companion')!;
    const phases:string[]=[];
    const obs=new MutationObserver(()=>phases.push(node.dataset.travel!));
    obs.observe(node,{attributes:true,attributeFilter:['data-travel']});
    Object.assign(window,{bitMotionPhases:phases});
  });
  await page.locator('[data-bit-context="project:overview"]').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await expect(bit).toHaveAttribute('data-requested-placement',/^context:project:/);
  await expect(bit).toHaveAttribute('data-travel','resting');
  expect(await page.evaluate(()=>((window as unknown as {bitMotionPhases:string[]}).bitMotionPhases))).not.toContain('jumping');
  await page.goto('/missing-bit-page');
  await expect(bit).toHaveAttribute('data-placement','404');
});

test('a genuine between-row ambiguity holds instead of thrashing between anchors and resolves after a decisive scroll',async({page})=>{
  await page.setViewportSize({width:1920,height:1080});await page.goto('/');
  const first=page.locator('[data-bit-anchor="experience-crowdsource"]'),next=page.locator('[data-bit-anchor="experience-alphaexplora"]');
  await first.evaluate(e=>e.closest('article')!.scrollIntoView({block:'center',behavior:'instant'}));
  const bit=page.locator('.bit-companion');
  await expect(bit).toHaveAttribute('data-placement','experience-crowdsource');
  await expect(bit).toHaveAttribute('data-travel','resting');
  const boundary=await page.evaluate(()=>{
    const upper=document.querySelector('[data-bit-anchor="experience-crowdsource"]')!.closest('article')!.getBoundingClientRect();
    const lower=document.querySelector('[data-bit-anchor="experience-alphaexplora"]')!.closest('article')!.getBoundingClientRect();
    const safeTop=(document.querySelector('.nav-bar')?.getBoundingClientRect().bottom??81)+20;
    const line=safeTop+(innerHeight-safeTop)*.45;
    return scrollY+(upper.bottom+lower.top)/2-line;
  });
  await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),boundary);
  await expect(bit).toHaveAttribute('data-anchor-uncertain','true');
  await expect(bit).toHaveAttribute('data-holding','true');
  await expect(bit).toHaveAttribute('data-travel','resting');
  for(const shift of [-2,2,0,-1,1]){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),boundary+shift);
    await page.waitForTimeout(85);
    await expect(bit).toHaveAttribute('data-placement','holding');
    await expect(bit).toHaveAttribute('data-travel','resting');
  }
  await next.evaluate(e=>e.closest('article')!.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(bit).toHaveAttribute('data-anchor-uncertain','false');
  await expect(bit).toHaveAttribute('data-placement','experience-alphaexplora');
  await expect(bit).toHaveAttribute('data-travel','resting');
});
