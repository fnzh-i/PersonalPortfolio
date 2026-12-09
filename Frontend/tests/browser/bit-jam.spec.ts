import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dancePatterns } from '../../src/app/components/mascot/bitJam';
import { rawPresence } from '../fixtures/lanyard';
test.use({viewport:{width:1440,height:1000},video:'on'});
test.beforeEach(async({page})=>{
 await page.route('https://api.lanyard.rest/**',r=>r.fulfill({status:503,json:{}}));
 await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));
 await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
});
test('lab indicators, interruptions, settling, themes, reduced motion and frame cost',async({page})=>{
 await page.goto('/__bit');const svg=page.locator('.bit-stage svg');
 await page.getByRole('button',{name:'Sleep now',exact:true}).click();await expect(svg).toHaveAttribute('data-expression','sleeping');
 await page.getByRole('button',{name:'Start simulated music'}).click();await expect(svg).toHaveAttribute('data-jamming','true');
 const dot=svg.locator('[data-dot]');await expect(dot).toHaveCSS('opacity','0');
 await expect.poll(async()=>svg.locator('[data-jam-note]').evaluateAll(es=>es.filter(e=>Number(e.getAttribute('opacity'))>0).length)).toBeGreaterThan(0);
 await expect(svg.locator('[data-sleep-symbol]')).toHaveAttribute('opacity','0');
 await page.getByRole('button',{name:'Next simulated track'}).click();await expect(dot).toHaveCSS('opacity','0');
 await page.getByRole('button',{name:'Interrupt with excitement'}).click();await expect(svg).toHaveAttribute('data-expression','excited');await expect(dot).toHaveCSS('opacity','0');
 await page.getByLabel('Lab appearance').selectOption('dark');await expect(dot).toHaveCSS('opacity','0');
 const metrics=await page.evaluate(async()=>{const intervals:number[]=[],costs:number[]=[];const original=SVGElement.prototype.setAttribute;SVGElement.prototype.setAttribute=function(...args:Parameters<typeof original>){const start=performance.now();original.apply(this,args);costs.push(performance.now()-start);};let last=performance.now();await new Promise<void>(resolve=>{function frame(t:number){intervals.push(t-last);last=t;if(intervals.length<120)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});SVGElement.prototype.setAttribute=original;return {frames:intervals.length,meanFrameMs:intervals.reduce((a,b)=>a+b,0)/intervals.length,maxFrameMs:Math.max(...intervals),svgAttributeCostMs:costs.reduce((a,b)=>a+b,0)};});
 await mkdir('../previews/bit-jam',{recursive:true});await writeFile('../previews/bit-jam/metrics.json',JSON.stringify(metrics,null,2));await page.evaluate(()=>scrollTo(0,0));await expect.poll(()=>svg.locator('[data-jam-note]').evaluateAll(es=>es.some(e=>Number(e.getAttribute('opacity'))>.2))).toBe(true);const box=await svg.boundingBox();await page.screenshot({path:'../previews/bit-jam/lab-dark.png',clip:{x:box!.x-20,y:box!.y-70,width:box!.width+40,height:box!.height+90}});
 await page.getByLabel('Simulate reduced motion').check();await expect(svg).toHaveAttribute('data-motion','reduced');await expect(dot).toHaveCSS('opacity','0');
 await expect.poll(()=>svg.locator('[data-jam-note]').evaluateAll(es=>es.every(e=>e.getAttribute('opacity')==='0'))).toBe(true);
 await expect(svg).toHaveAttribute('data-expression','listening');
 const pose=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(600);expect(await svg.locator('[data-body]').getAttribute('transform')).toBe(pose);
 await page.getByRole('button',{name:'Stop simulated music'}).click();await expect(svg).toHaveAttribute('data-jamming','false');await expect(dot).toHaveCSS('opacity','1');
});
test('real shared Lanyard activates jam, retains it during track changes, then ends; responsive bounds',async({page})=>{
 let socket:import('@playwright/test').WebSocketRoute;
 await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>{socket=s;s.onMessage(m=>{if(JSON.parse(String(m)).op===2)s.send(JSON.stringify({op:0,t:'INIT_STATE',d:rawPresence()}));});s.send(JSON.stringify({op:1,d:{heartbeat_interval:30000}}));});
 await page.goto('/');const svg=page.locator('.bit-companion svg');await expect(svg).toHaveAttribute('data-jamming','true');await expect(svg.locator('[data-dot]')).toHaveCSS('opacity','0');
 for(const width of [390,768,1440]){await page.setViewportSize({width,height:1000});await expect(svg).toHaveAttribute('data-jamming','true');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`../previews/bit-jam/production-${width}.png`});}
 const data=rawPresence();data.spotify.song='Next track';socket!.send(JSON.stringify({op:0,t:'PRESENCE_UPDATE',d:data}));await expect(svg.locator('[data-dot]')).toHaveCSS('opacity','0');
 data.listening_to_spotify=false;socket!.send(JSON.stringify({op:0,t:'PRESENCE_UPDATE',d:data}));await expect(svg).toHaveAttribute('data-jamming','false');
});

test('all dance patterns, simulated failures, explicit sleep and hidden document recover without a dot',async({page})=>{
 await page.goto('/__bit');const svg=page.locator('.bit-stage svg'),dot=svg.locator('[data-dot]');
 await page.getByRole('button',{name:'Start simulated music'}).click();await expect(svg).toHaveAttribute('data-jamming','true');
 for(const pattern of dancePatterns){await page.getByLabel('Dance pattern').selectOption(pattern);await expect(svg).toHaveAttribute('data-dance',pattern);await expect(dot).toHaveCSS('opacity','0');}
 for(const failure of ['stale','disconnected']){await page.getByLabel('Presence simulation').selectOption(failure);await expect(svg).toHaveAttribute('data-jamming','false');await page.getByLabel('Presence simulation').selectOption('none');await expect(svg).toHaveAttribute('data-jamming','true');await expect(dot).toHaveCSS('opacity','0');}
 await page.getByRole('button',{name:'Sleep now',exact:true}).click();await expect(svg).toHaveAttribute('data-jamming','false');await expect(svg).toHaveAttribute('data-expression','sleeping');
 await page.getByRole('button',{name:'Wake up',exact:true}).click();await expect(svg).toHaveAttribute('data-jamming','true');await expect(dot).toHaveCSS('opacity','0');
 await svg.scrollIntoViewIfNeeded();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 const pose=await svg.locator('[data-body]').getAttribute('transform');await page.waitForTimeout(300);expect(await svg.locator('[data-body]').getAttribute('transform')).toBe(pose);
 expect(await svg.locator('[data-jam-note]').evaluateAll(es=>es.every(e=>e.getAttribute('opacity')==='0'))).toBe(true);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});await expect(svg).toHaveAttribute('data-jamming','true');await expect(dot).toHaveCSS('opacity','0');
});

test('jump laboratory interrupts and resumes the same persistent jam without showing the dot',async({page})=>{
 await page.goto('/__bit');await page.getByRole('button',{name:'Start simulated music'}).click();
 const avatar=page.locator('.bit-jump-avatar'),svg=avatar.locator('svg');await avatar.scrollIntoViewIfNeeded();
 await expect(svg).toHaveAttribute('data-jamming','true');await expect(svg.locator('[data-dot]')).toHaveCSS('opacity','0');
 await page.getByRole('button',{name:'Jump to destination',exact:true}).click();
 await page.getByRole('button',{name:'Interrupt jump',exact:true}).click();
 await expect(avatar).toHaveAttribute('data-phase','resting');await expect(svg).toHaveAttribute('data-jamming','true');await expect(svg.locator('[data-dot]')).toHaveCSS('opacity','0');
 await expect.poll(()=>svg.locator('[data-jam-note]').evaluateAll(es=>es.some(e=>Number(e.getAttribute('opacity'))>0))).toBe(true);
 await page.screenshot({path:'../previews/bit-jam/jump-lab.png'});
});

test('musical notes have clean open stems, a curved flag and a separate narrow beam',async({page})=>{
 await page.goto('/__bit');await page.getByRole('button',{name:'Start simulated music'}).click();
 const svg=page.locator('.bit-stage svg'),notes=svg.locator('[data-jam-note]');
 await expect(notes).toHaveCount(5);
 for(const stem of await notes.locator('[data-note-stem]').all()){
  await expect(stem).toHaveAttribute('fill','none');await expect(stem).toHaveCSS('stroke-width','1.6px');
 }
 await expect(notes.nth(0).locator('[data-note-flag]')).toHaveAttribute('d',/C/);
 await expect(notes.nth(1).locator('[data-note-beam]')).toHaveCount(1);
 await expect(notes.nth(2).locator('[data-note-flag],[data-note-beam]')).toHaveCount(0);
 await page.getByLabel('Lab appearance').selectOption('dark');await page.evaluate(()=>scrollTo(0,0));
 await expect(notes.first()).toHaveCSS('color','rgb(120, 147, 255)');
 await expect.poll(()=>notes.evaluateAll(es=>es.filter(e=>Number(e.getAttribute('opacity'))>.3).length)).toBeGreaterThan(1);
 const b=await svg.boundingBox();await mkdir('../previews/bit-jam',{recursive:true});
 await page.screenshot({path:'../previews/bit-jam/refined-notes-dark.png',clip:{x:b!.x-20,y:b!.y-70,width:b!.width+40,height:b!.height+90}});
 await page.getByLabel('Lab appearance').selectOption('light');await page.evaluate(()=>scrollTo(0,0));
 await expect(notes.first()).toHaveCSS('color','rgb(35, 69, 232)');
 await page.screenshot({path:'../previews/bit-jam/refined-notes-light.png',clip:{x:b!.x-20,y:b!.y-70,width:b!.width+40,height:b!.height+90}});
});
