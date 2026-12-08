import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const output=new URL('../../previews/undocumented-features/',import.meta.url).pathname;
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH});
const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:output,size:{width:1440,height:900}}});
const page=await context.newPage();
await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174');await page.waitForSelector('html[data-undocumented-ready="true"]');
const metrics={navigation:await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domContentLoadedMs:n.domContentLoadedEventEnd,responseMs:n.responseEnd};})};
for(const theme of ['light','dark']){
  await page.getByLabel('Appearance',{exact:true}).selectOption(theme);await page.getByRole('link',{name:'FN.SH home'}).focus();
  const start=Date.now();await page.keyboard.press('Backquote');await page.getByRole('dialog').waitFor();metrics[`${theme}TerminalOpenWallMs`]=Date.now()-start;
  await page.screenshot({animations:'disabled',path:output+`desktop-terminal-${theme}.png`});
  await page.getByLabel('Terminal command').fill('projects');await page.getByLabel('Terminal command').press('Enter');await page.waitForTimeout(250);
  await page.getByLabel('Terminal command').fill('achievements');await page.getByLabel('Terminal command').press('Enter');await page.getByText('Local preferences',{exact:true}).waitFor();await page.screenshot({animations:'disabled',path:output+`desktop-achievements-${theme}.png`});
  await page.getByRole('button',{name:'BIT release notes'}).click();await page.getByText('Spatial awareness',{exact:true}).waitFor();await page.screenshot({animations:'disabled',path:output+`desktop-release-notes-${theme}.png`});await page.keyboard.press('Escape');
}
await page.goto((process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174')+'/#contact');await page.getByRole('button',{name:'Initialize collaboration()'}).click();await page.screenshot({animations:'disabled',path:output+'desktop-contact-dark.png'});
await page.goto((process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174')+'/not-a-route');await page.getByText('FN.SH / UNEXPECTED EXCEPTION').waitFor();await page.screenshot({animations:'disabled',path:output+'desktop-404-dark.png'});
await page.setViewportSize({width:390,height:844});await page.goto(process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174');await page.waitForSelector('html[data-undocumented-ready="true"]');
for(const theme of ['light','dark']){await page.getByLabel('Appearance',{exact:true}).selectOption(theme);await page.getByRole('link',{name:'FN.SH home'}).focus();await page.keyboard.press('Backquote');await page.getByRole('dialog').waitFor();await page.screenshot({animations:'disabled',path:output+`mobile-terminal-${theme}.png`});await page.keyboard.press('Escape');}
metrics.animationFrameIntervalsMs=await page.evaluate(()=>new Promise(resolve=>{const samples=[];let last=performance.now();const frame=now=>{samples.push(now-last);last=now;if(samples.length<120)requestAnimationFrame(frame);else{const sorted=samples.slice(1).sort((a,b)=>a-b);resolve({samples:sorted.length,median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.floor(sorted.length*.95)]});}};requestAnimationFrame(frame);}));
metrics.pageErrors=errors;metrics.note='Local development build; mocked unavailable integrations; timing includes automation overhead. No production performance claim.';
await writeFile(output+'runtime-metrics.json',JSON.stringify(metrics,null,2)+'\n');
const video=page.video();await context.close();await video.saveAs(output+'interaction-demo.webm');await browser.close();
console.log(JSON.stringify(metrics,null,2));
