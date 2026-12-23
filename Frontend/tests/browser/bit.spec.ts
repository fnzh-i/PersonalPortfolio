import { test, expect } from "@playwright/test";
import { rawPresence } from "../fixtures/lanyard";
import AxeBuilder from "@axe-core/playwright";

async function showPerch(page:import('@playwright/test').Page){
  await page.locator('.hero-portrait-media').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(page.locator('.bit-companion')).toBeVisible();
}
test.beforeEach(async({page})=>{
  await page.route("https://api.lanyard.rest/v1/users/*",r=>r.fulfill({status:503,json:{success:false}}));
  await page.routeWebSocket("wss://api.lanyard.rest/socket",s=>s.close());
});
test("lab morphs every expression, interrupts, sleeps, wakes and respects reduced motion",async({page})=>{
  await page.goto('/__bit');const svg=page.locator('.bit-stage svg');
  for(const name of ['idle','curious','happy','excited','wink','thinking','coding','listening','surprised','confused','sleepy','sleeping','error','focused','proud','waking']){
    await page.getByRole('button',{name,exact:true}).click();await expect(svg).toHaveAttribute('data-expression',name);await expect(svg.locator('[data-eye]').first()).toHaveAttribute('d',/^M.+ C/);
  }
  await page.getByRole('button',{name:'Automatic behavior'}).click();
  await page.getByLabel('Persistent activity').selectOption('listening');await expect(svg).toHaveAttribute('data-expression','listening');
  await page.getByRole('button',{name:'Interrupt with excitement'}).click();await expect(svg).toHaveAttribute('data-expression','excited');await expect(svg).toHaveAttribute('data-expression','listening');
  await page.getByRole('button',{name:'Sleep now'}).click();await expect(svg).toHaveAttribute('data-expression','sleeping');
  await page.getByRole('button',{name:'Wake up',exact:true}).click();await expect(svg).toHaveAttribute('data-expression','waking');await expect(svg).toHaveAttribute('data-expression','idle');
  await page.getByLabel('Simulate reduced motion').check();await expect(svg).toHaveAttribute('data-motion','reduced');
  const pose=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(500);expect(await svg.locator('[data-body]').getAttribute('transform')).toBe(pose);
  await page.getByLabel('Lab appearance').selectOption('dark');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
});
test("one persistent companion survives routes, keyboard activation, reduced motion and 404",async({page})=>{
  await page.goto('/');await showPerch(page);const mascot=page.getByRole('button',{name:'Say hello to BIT, the digital companion'});
  await expect(mascot).toHaveCount(1);await mascot.focus();await page.keyboard.press('Enter');await expect(mascot.locator('svg')).toHaveAttribute('data-expression','surprised');await expect(mascot.locator('svg')).toHaveAttribute('data-expression','excited');
  await page.evaluate(()=>{(document.querySelector('.bit-companion') as HTMLElement).dataset.instance='original';});
  await page.getByRole('link',{name:'The person behind it'}).click();await expect(page.locator('.bit-companion')).toHaveAttribute('data-instance','original');
  await page.emulateMedia({reducedMotion:'reduce'});await expect(mascot.locator('svg')).toHaveAttribute('data-motion','reduced');
  await page.goto('/missing-bit-page');await expect(page.locator('.bit-companion')).toHaveAttribute('data-placement','404');await expect(mascot.locator('svg')).toHaveAttribute('data-expression','confused');await expect(page.getByRole('link',{name:'RETURN TO REALITY'})).toBeVisible();
});
test("responsive placement reserves space and touch taps do not become hover",async({page})=>{
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});await page.goto('/');await showPerch(page);const mascot=page.locator('.bit-companion');await expect(mascot).toHaveAttribute('data-placement',/portrait|selected-work-home|technical-capabilities-heading/);
    const box=await mascot.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);
    const size=await mascot.locator('button.bit-button').boundingBox();expect(width<=600?[64,56,48]:width<1024?[80,68,60,56,48]:[80,68,56]).toContain(size!.width);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
});

test("autonomous blink, gaze, visibility suspension and cleanup",async({page})=>{
  await page.goto('/__bit');const svg=page.locator('.bit-stage svg');await expect(svg).toHaveAttribute('data-expression','idle');
  const box=await svg.boundingBox();await page.mouse.move(box!.x+box!.width/2+120,box!.y+box!.height/2-60);
  await expect.poll(()=>svg.locator('[data-face]').getAttribute('transform')).toMatch(/translate\([1-5]/);
  await page.mouse.move(0,0);await expect.poll(async()=>{
    const transform=await svg.locator('[data-face]').getAttribute('transform');return Math.abs(Number(transform!.match(/translate\(([^ ]+)/)![1]));
  }).toBeLessThan(.01);
  await expect.poll(async()=>{
    const transform=await svg.locator('[data-face]').getAttribute('transform');return Number(transform!.match(/scale\(1 ([^)]+)/)![1]);
  },{timeout:8500,intervals:[16]}).toBeLessThan(.25);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  const frozen=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(300);expect(await svg.locator('[data-body]').getAttribute('transform')).toBe(frozen);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
  await expect.poll(()=>svg.locator('[data-body]').getAttribute('transform')).not.toBe(frozen);
  await page.goto('/');await showPerch(page);await page.locator('.bit-companion').scrollIntoViewIfNeeded();
  await page.evaluate(()=>{
    const svg=document.querySelector('.bit-companion svg')!;let writes=0;const observer=new MutationObserver(()=>writes++);observer.observe(svg,{attributes:true,subtree:true});
    Object.assign(window,{bitDetached:()=>writes});
  });
  await page.evaluate(()=>{history.pushState({},'', '/__bit');window.dispatchEvent(new PopStateEvent('popstate'));});
  await expect(page.locator('.bit-companion')).toHaveCount(0);await page.waitForTimeout(50);
  const before=await page.evaluate(()=>(window as unknown as {bitDetached:()=>number}).bitDetached());await page.waitForTimeout(300);
  expect(await page.evaluate(()=>(window as unknown as {bitDetached:()=>number}).bitDetached())).toBe(before);
});
test("touch activation keeps scrolling native and respects OS reduced motion",async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});const page=await context.newPage();
  await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
  await page.goto('/');await showPerch(page);const button=page.locator('.bit-button');await button.scrollIntoViewIfNeeded();await button.tap();await expect(button.locator('svg')).toHaveAttribute('data-expression','surprised');await expect(button.locator('svg')).toHaveAttribute('data-motion','reduced');
  const box=await button.boundingBox();expect([64,56,48]).toContain(box!.width);expect(await button.evaluate(e=>getComputedStyle(e).touchAction)).toBe('manipulation');
  await context.close();
});


test("shared Lanyard activity and committed deck navigation drive the same character",async({page})=>{
  let socket:import('@playwright/test').WebSocketRoute|undefined;let connections=0;
  await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>{socket=s;connections++;s.onMessage(message=>{if(JSON.parse(String(message)).op===2)s.send(JSON.stringify({op:0,t:'INIT_STATE',d:rawPresence()}));});s.send(JSON.stringify({op:1,d:{heartbeat_interval:30000}}));});
  await page.goto('/');await showPerch(page);const svg=page.locator('.bit-companion svg');await page.locator('.bit-companion .bit-button').scrollIntoViewIfNeeded();
  await expect(svg).toHaveAttribute('data-activity','jamming');await expect(svg.locator('[data-dot]')).toHaveCSS('opacity','0');await page.locator('.bit-companion .bit-button').click();await expect(svg).toHaveAttribute('data-expression','happy');await expect(svg).toHaveAttribute('data-activity','jamming');expect(connections).toBe(1);
  const music=rawPresence();music.activities=music.activities.filter(a=>a.type!==0);
  socket!.send(JSON.stringify({op:0,t:'PRESENCE_UPDATE',d:music}));await expect(svg).toHaveAttribute('data-expression','listening');
  // The refreshed deck starts on Notchako, followed by Notako. BIT's
  // existing committed-deck reaction for Notako is happy, then music resumes.
  // Capture the transient pose before the click instead of waiting for an
  // incidental anchor landing or scrolling BIT itself into view.
  await svg.evaluate(node=>{
    const poses:string[]=[];
    const observer=new MutationObserver(()=>poses.push(node.getAttribute('data-expression')??''));
    observer.observe(node,{attributes:true,attributeFilter:['data-expression']});
    Object.assign(window,{bitDeckPoses:poses,stopBitDeckPoseTrace:()=>observer.disconnect()});
  });
  await page.getByRole('button',{name:'Next project',exact:true}).click();
  await expect(page.locator('.project-deck').getByRole('status')).toContainText('2 of 4: Notako');
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {bitDeckPoses:string[]}).bitDeckPoses)).toContain('happy');
  await expect(svg).toHaveAttribute('data-expression','listening');await expect(svg).toHaveAttribute('data-activity','jamming');
  await page.evaluate(()=>(window as unknown as {stopBitDeckPoseTrace:()=>void}).stopBitDeckPoseTrace());
  socket!.send(JSON.stringify({op:0,t:'PRESENCE_UPDATE',d:rawPresence('offline')}));await expect(svg).toHaveAttribute('data-expression','idle');expect(connections).toBe(1);
});

test("approved anchors use curved motion, follow deck direction and settle without covering controls",async({page})=>{
  await page.setViewportSize({width:1800,height:1000});await page.goto('/');await showPerch(page);const mascot=page.locator('.bit-companion');await expect(mascot).toHaveAttribute('data-placement',/portrait|selected-work-home|technical-capabilities-heading/);
  await page.locator('.bit-portrait-anchor').scrollIntoViewIfNeeded();await expect(mascot).toHaveAttribute('data-travel','resting');
  await page.getByRole('button',{name:'Next project',exact:true}).click();
  await page.locator('#selected-work').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'center'}));
  await expect(mascot).toHaveAttribute('data-placement',/selected-work-home/);await expect(mascot).toHaveAttribute('data-travel',/jumping|resting/);
  await expect(mascot).toHaveAttribute('data-travel','resting');
  const collisions=await mascot.evaluate(node=>{const a=node.getBoundingClientRect();const painted={left:a.left+a.width*.08,right:a.right-a.width*.02,top:a.top+a.height*.08,bottom:a.bottom-a.height*.02};return [...document.querySelectorAll('a,button,input,select')].filter(el=>!node.contains(el)&&!el.closest('[inert]')&&el.checkVisibility()).filter(el=>{const r=el.getBoundingClientRect();return painted.left<r.right&&painted.right>r.left&&painted.top<r.bottom&&painted.bottom>r.top;}).map(el=>el.textContent);});expect(collisions).toEqual([]);
  await page.locator('#contact').scrollIntoViewIfNeeded();await expect(mascot).toHaveAttribute('data-placement',/contact-final|about-rest/);await expect(mascot).toHaveAttribute('data-travel','resting');
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.bit-portrait-anchor').scrollIntoViewIfNeeded();await expect(mascot).toHaveAttribute('data-travel','resting');
});


test("BIT follows every scroll section and internal page, and deliberate presses cycle expressions",async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');await showPerch(page);const companion=page.locator('.bit-companion');const button=companion.locator('.bit-button');
  for(const section of ['introduction','selected-work','capabilities','about-me','contact']){
    await page.locator('#'+section).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
    await expect(companion).toBeVisible();await expect.poll(async()=>{const b=await companion.boundingBox();return !!b&&b.y>=80&&b.y+b.height<=900;}).toBeTruthy();
  }
  // A safe fallback can still be the initial sleeping perch after rapid scrolling.
  await button.click();await expect(button.locator('svg')).toHaveAttribute('data-expression',/happy|surprised|excited/);
  if(await button.locator('svg').getAttribute('data-expression')!=='happy'){await expect(button.locator('svg')).toHaveAttribute('data-expression','idle');await button.click();await expect(button.locator('svg')).toHaveAttribute('data-expression','happy');}
  for(const name of ['wink','surprised','proud','excited','thinking']){await page.waitForTimeout(450);await button.click();await expect(button.locator('svg')).toHaveAttribute('data-expression',name);await page.waitForTimeout(450);}
  await page.locator('nav[aria-label="Main navigation"]').getByRole('link',{name:/About/i}).click();await expect(companion).toBeVisible();await expect(companion).toHaveCount(1);
  await page.locator('nav[aria-label="Main navigation"]').getByRole('link',{name:/Projects/i}).click();await expect(companion).toBeVisible();await page.mouse.wheel(0,900);await expect(companion).toBeVisible();
});


test("BIT retains the approved FIG. 01 shoulder perch, then follows the scroll",async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');await showPerch(page);const mascot=page.locator('.bit-companion');await expect(mascot).toHaveAttribute('data-placement','portrait');
  const bit=await mascot.boundingBox(),photo=await page.locator('.hero-portrait-media').boundingBox();expect(bit!.x).toBeGreaterThan(photo!.x+photo!.width*.6);expect(bit!.x+bit!.width).toBeLessThan(photo!.x+photo!.width);expect(bit!.y+bit!.height).toBeGreaterThan(photo!.y+photo!.height*.6);expect(bit!.y+bit!.height).toBeLessThan(photo!.y+photo!.height*.8);
  await page.locator('#capabilities').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await expect(mascot).toBeVisible();await expect(mascot).not.toHaveAttribute('data-placement','portrait');
});

test("Beyond the code meets Contact directly with no mascot controls row",async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');await showPerch(page);
  await expect(page.locator('.bit-identity')).toHaveCount(0);
  const dimensions=await page.locator('.about-preview').evaluate(e=>({top:parseFloat(getComputedStyle(e).paddingTop),bottom:parseFloat(getComputedStyle(e).paddingBottom)}));expect(dimensions.top).toBeLessThanOrEqual(56);expect(dimensions.bottom).toBeLessThanOrEqual(56);
  await expect(page.locator('.bit-preferences,.bit-controls,.bit-fallback')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Pause motion'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Hide',exact:true})).toHaveCount(0);
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:900});
    const gap=await page.evaluate(()=>document.querySelector('#contact')!.getBoundingClientRect().top-document.querySelector('#main-content')!.getBoundingClientRect().bottom);
    expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  }
});


test("shoulder sleep replaces the dot with fading gray Zzz and click wakes with a surprised jump then excitement",async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/');await showPerch(page);
  const svg=page.locator('.bit-companion svg'),button=page.locator('.bit-companion .bit-button');
  await expect(svg).toHaveAttribute('data-expression','sleeping');
  await expect(svg.locator('[data-dot]')).toHaveAttribute('opacity','0');
  const symbols=svg.locator('[data-sleep-symbol]');await expect(symbols).toHaveCount(1);await expect(symbols.first()).toHaveText('Zzz...');
  const before=await symbols.first().getAttribute('transform');await page.mouse.move(20,20);await page.waitForTimeout(150);
  expect(await symbols.first().getAttribute('transform')).not.toBe(before);await expect(svg).toHaveAttribute('data-expression','sleeping');
  const shadow=svg.locator('[data-perch-shadow]');await expect(shadow).toHaveAttribute('opacity','0.22');
  const sleeping=await svg.locator('[data-body]').getAttribute('transform');
  await page.screenshot({path:'../previews/bit-contextual/shoulder-sleeping.png'});
  await button.click();await expect(svg).toHaveAttribute('data-expression','surprised');
  await page.waitForTimeout(220);expect(await svg.locator('[data-body]').getAttribute('transform')).not.toBe(sleeping);
  expect(Number(await shadow.getAttribute('rx'))).toBeLessThan(36);
  await expect(symbols.first()).toHaveAttribute('opacity','0');
  await page.screenshot({path:'../previews/bit-contextual/shoulder-surprised.png'});
  await expect(svg).toHaveAttribute('data-expression','excited');await page.screenshot({path:'../previews/bit-contextual/shoulder-excited.png'});
  await expect(svg).toHaveAttribute('data-expression','idle');
  await button.click();await expect(svg).toHaveAttribute('data-expression','happy');
});


test("five quick presses overload BIT with cross eyes and a brief shake, then recover",async({page})=>{
  await page.goto('/');await showPerch(page);const button=page.locator('.bit-companion .bit-button'),svg=button.locator('svg');
  for(let i=0;i<5;i++)await button.click({delay:40});
  await expect(svg).toHaveAttribute('data-expression','error');
  await page.waitForTimeout(180);
  for(const extra of await svg.locator('[data-extra]').all())expect(Number(await extra.getAttribute('opacity'))).toBeGreaterThan(.3);
  const body=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(70);
  expect(await svg.locator('[data-body]').getAttribute('transform')).not.toBe(body);
  await button.click();await expect(svg).toHaveAttribute('data-expression','error');
  await page.screenshot({path:'../previews/bit-contextual/shoulder-overloaded.png'});
  await expect(svg).toHaveAttribute('data-expression','idle');
  await button.click();await expect(svg).toHaveAttribute('data-expression','proud');
  await page.emulateMedia({reducedMotion:'reduce'});
  for(let i=0;i<5;i++)await button.click();await expect(svg).toHaveAttribute('data-expression','error');
  const still=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(300);
  expect(await svg.locator('[data-body]').getAttribute('transform')).toBe(still);
});
