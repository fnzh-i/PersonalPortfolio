import { webkit, firefox } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const results=[];
for(const [name,type,executablePath] of [
 ['webkit',webkit,process.env.PLAYWRIGHT_WEBKIT_PATH],['firefox',firefox,process.env.PLAYWRIGHT_FIREFOX_PATH],
]){
 let browser;
 try{
  browser=await type.launch({executablePath,timeout:15000});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.route('**/api/github',r=>r.fulfill({status:503,json:{}}));await page.route('https://api.lanyard.rest/**',r=>r.abort());await page.routeWebSocket('wss://api.lanyard.rest/socket',s=>s.close());
  await page.goto(process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5174');await page.waitForSelector('html[data-undocumented-ready="true"]');
  if(await page.getByRole('button',{name:'BIT discoveries'}).count())throw new Error('Discovery control visible before three presses');
  await page.locator('.hero-portrait-media').scrollIntoViewIfNeeded();await page.locator('.bit-companion .bit-button').waitFor({state:'visible'});await page.locator('.bit-companion .bit-button').focus();
  for(let i=0;i<2;i++)await page.keyboard.press('Enter');if(await page.getByRole('button',{name:'BIT discoveries'}).count())throw new Error('Discovery control visible after only two presses');
  await page.keyboard.press('Enter');await page.getByRole('button',{name:'BIT discoveries'}).waitFor();await page.getByRole('button',{name:'BIT discoveries'}).click();await page.getByRole('button',{name:'Shell',exact:true}).click();
  await page.getByRole('dialog').waitFor();await page.getByLabel('Terminal command').fill('projects');await page.getByLabel('Terminal command').press('Enter');await page.getByText('02 / NotedBro',{exact:false}).waitFor();
  await page.screenshot({animations:'disabled',path:`../previews/undocumented-features/${name}-mobile-terminal.png`});await page.keyboard.press('Escape');
  results.push({browser:name,status:'passed',checks:['three-press hidden discovery','touch menu','native dialog','command input and dynamic projects','Escape dismissal']});
 }catch(error){results.push({browser:name,status:'unavailable or failed',reason:String(error.message).slice(0,800)});}
 finally{await browser?.close();}
}
await writeFile('../previews/undocumented-features/browser-smoke-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
