import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH});
const out=new URL('../../previews/fluid-typography/',import.meta.url).pathname;
const results=[];
for(const width of [320,390,768,1440])for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce',colorScheme:theme});
 const page=await context.newPage();await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.fulfill({status:503,json:{}}));await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
 let before;
 for(const [label,port]of [['before',5174],['after',5173]]){
  await page.goto(`http://127.0.0.1:${port}/`);await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'.reactive-dot-grid,.bit-companion,.hero-visual,.scroll-rail{visibility:hidden!important}'});
  await page.locator('.hero-copy').screenshot({path:`${out}${label}-${width}-${theme}.png`});
  await page.locator('.hero h1').screenshot({path:`${out}${label}-name-${width}-${theme}.png`});
  const measure=await page.locator('.hero-copy').evaluate(root=>[...root.querySelectorAll('h1,p,a')].map(n=>{const s=getComputedStyle(n);return{text:n.textContent.replace(/\s+/g,' ').trim(),box:n.getBoundingClientRect().toJSON(),type:[s.fontFamily,s.fontSize,s.fontWeight,s.letterSpacing,s.lineHeight,s.textAlign,s.color]};}));
  if(label==='before')before=measure;else results.push({width,theme,typographyEqual:JSON.stringify(before.map(v=>v.type))===JSON.stringify(measure.map(v=>v.type)),roleGapDelta:(measure[2].box.top-measure[1].box.bottom)-(before[2].box.top-before[1].box.bottom),before,after:measure});
 }
 await context.close();
}
await fs.writeFile(out+'comparison.json',JSON.stringify(results,null,2));console.log(results);await browser.close();
