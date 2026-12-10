import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.fulfill({status:503,json:{}}));await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
await page.goto('http://127.0.0.1:5173/__fluid');await page.evaluate(()=>document.fonts.ready);
await page.locator('.section').first().scrollIntoViewIfNeeded();
const result=await page.evaluate(async()=>{
 const frames=[],longTasks=[];let shift=0;
 const tasks=new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration)));tasks.observe({type:'longtask',buffered:false});
 const shifts=new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)shift+=entry.value;});shifts.observe({type:'layout-shift',buffered:false});
 const start=performance.now();let last=start;
 document.querySelectorAll('button').forEach(button=>{if(button.textContent==='Replay')button.click();});
 await new Promise(resolve=>{function sample(now){frames.push(now-last);last=now;if(now-start<2300)requestAnimationFrame(sample);else resolve();}requestAnimationFrame(sample);});
 tasks.disconnect();shifts.disconnect();frames.sort((a,b)=>a-b);
 return {viewport:[innerWidth,innerHeight],sampleMs:performance.now()-start,frameCount:frames.length,medianFrameMs:frames[Math.floor(frames.length*.5)],p95FrameMs:frames[Math.floor(frames.length*.95)],maxFrameMs:frames.at(-1),framesOver25Ms:frames.filter(n=>n>25).length,longTaskDurationsMs:longTasks,layoutShiftScore:shift,remainingLayers:document.querySelectorAll('.fluid-layer').length,remainingFluidAnimations:[...document.querySelectorAll('.fluid-root')].flatMap(n=>n.getAnimations({subtree:true})).length};
});
console.log(JSON.stringify(result,null,2));await fs.writeFile(new URL('../../previews/fluid-typography/performance.json',import.meta.url),JSON.stringify(result,null,2));await browser.close();
