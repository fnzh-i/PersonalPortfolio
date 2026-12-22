import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {PROJECTS_DATA} from '../../src/app/components/data/projectsData';
import {routeGuideContext,resolveGuideContext} from '../../src/app/features/undocumented/bitGuideRegistry';
test.beforeEach(async({page})=>{
  await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));
  await page.route('https://api.lanyard.rest/**',r=>r.abort());
  await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
const readGuide=(page:import('@playwright/test').Page)=>page.getByRole('button',{name:'Ask BIT about this section'});
test('all public routes and actual project markers resolve to real guide context',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  const paths=['/','/about','/skills','/stack','/projects',...PROJECTS_DATA.map(p=>'/projects/'+p.id),'/missing-bit-guide'];
  for(const path of paths){
    await page.goto(path);await expect(page.locator('.bit-companion')).toHaveCount(1);
    await expect(page.locator('.route-loading')).toHaveCount(0);
    const markers=await page.locator('[data-bit-context]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-bit-context')!));
    expect(markers.length).toBeGreaterThan(2);
    for(const key of markers)expect(resolveGuideContext(path,key),path+' '+key).not.toBeNull();
    expect(routeGuideContext(path)).not.toBeNull();
    if(path.startsWith('/projects/')&&PROJECTS_DATA.some(p=>path.endsWith('/'+p.id))){
      expect(markers).toContain('project:overview');expect(markers).toContain('project:technical');
    }
  }
});
test('guide explicit context, detail, quiet preference, accessible focus and cross-route singleton',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/projects/notchako');await expect(readGuide(page)).toBeVisible();await readGuide(page).focus();await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'BIT / Your portfolio guide'});await expect(dialog).toBeVisible();await expect(dialog.getByRole('status')).toContainText(/notchako|notch/i);
  await dialog.getByRole('button',{name:'Tell me more'}).click();await expect(dialog.getByRole('status')).toContainText(/notch|macos/i);
  await dialog.getByLabel('Automatic section guide').uncheck();await dialog.getByLabel('BIT animations').uncheck();
  expect((await new AxeBuilder({page}).include('.bit-guide-surface').analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(readGuide(page)).toBeFocused();
  await page.locator('.bit-companion').evaluate(e=>e.setAttribute('data-test-instance','same'));
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Stack/i}).click();
  await expect(page.locator('.bit-companion')).toHaveAttribute('data-test-instance','same');await expect(readGuide(page)).toBeVisible();
  await readGuide(page).click();await expect(dialog.getByRole('status')).toContainText(/toolkit|tools|language/i);
  await expect(dialog.getByLabel('Automatic section guide')).not.toBeChecked();
  await dialog.getByLabel('BIT dialogue').uncheck();await expect(dialog.getByRole('status')).toContainText('BIT is muted');
  await dialog.getByLabel('BIT dialogue').check();await expect(dialog.getByRole('status')).not.toContainText('BIT is muted');
  await page.keyboard.press('Escape');
});
test('natural wheel triggers dizzy once and warning recovers; commanded navigation is not a dizzy episode',async({page})=>{
  await page.setViewportSize({width:1920,height:1080});await page.goto('/');
  await page.waitForTimeout(800);
  const bit=page.locator('.bit-companion');await expect(bit).toHaveAttribute('data-travel','resting');
  await page.evaluate(()=>{
    const e=document.querySelector('.bit-companion')!,states:string[]=[];
    const observer=new MutationObserver(()=>states.push(e.getAttribute('data-scroll-state')+'|'+e.querySelector('svg')?.getAttribute('data-expression')));
    observer.observe(e,{subtree:true,attributes:true,attributeFilter:['data-scroll-state','data-expression']});
    Object.assign(window,{bitObservedStates:states});
  });
  await page.mouse.move(1200,900);
  for(let i=0;i<5;i++){await page.mouse.wheel(0,350);await page.waitForTimeout(70);}
  for(let i=0;i<8;i++){await page.mouse.wheel(0,6);await page.waitForTimeout(120);}
  await expect(page.locator('.bit-dialogue[data-speech-id="fast-scroll"]')).toBeVisible({timeout:5500});
  await expect(page.locator('.bit-dialogue[data-speech-id="fast-scroll"]')).toHaveText('Hey! Slow down!');
  const observed=await page.evaluate(()=>((window as unknown as {bitObservedStates:string[]}).bitObservedStates));
  expect(observed.some(s=>s.startsWith('fast|'))).toBeTruthy();
  expect(observed.some(s=>s.endsWith('|dizzy'))).toBeTruthy();
  await expect(bit).toHaveAttribute('data-scroll-state','settled');
  await expect(bit.locator('svg')).not.toHaveAttribute('data-expression','dizzy');
  await page.evaluate(()=>((window as unknown as {bitObservedStates:string[]}).bitObservedStates).splice(0));
  await page.locator('#contact').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForTimeout(500);
  expect(await page.evaluate(()=>((window as unknown as {bitObservedStates:string[]}).bitObservedStates).some(s=>s.startsWith('fast|')))).toBeFalsy();
});
test('automatic guide delivers a safe contextual bubble, suppresses while editing and does not replay on a small revisit',async({page})=>{
  await page.setViewportSize({width:1920,height:1080});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  const bubble=page.locator('.bit-dialogue[data-speech-kind="guide"]');await expect(bubble).toBeVisible({timeout:18000});
  await expect(bubble).toContainText(/built|work|project/i);
  const safe=await page.evaluate(async()=>{
    const {scanSpatialMap}=await import('/src/app/components/mascot/spatial/scanner.ts');const r=document.querySelector('.bit-dialogue')!.getBoundingClientRect();const map=scanSpatialMap();
    return [...map.hard,...map.restricted].every(o=>!(r.x<o.x+o.width&&r.right>o.x&&r.y<o.y+o.height&&r.bottom>o.y))&&r.x>=map.viewport.x&&r.right<=map.viewport.x+map.viewport.width&&r.y>=map.viewport.y&&r.bottom<=map.viewport.y+map.viewport.height;
  });expect(safe).toBeTruthy();
  await page.evaluate(()=>{const input=document.createElement('input');input.id='bit-guide-typing';document.body.append(input);input.focus();});
  await expect(bubble).toBeHidden();
  await page.evaluate(()=>{document.getElementById('bit-guide-typing')?.remove();scrollBy({top:5,behavior:'instant'});});
  await page.waitForTimeout(1250);await expect(bubble).toBeHidden();
});
