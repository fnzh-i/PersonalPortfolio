import test from 'node:test';
import { BitController } from '../src/app/components/mascot/bitEngine.ts';
import assert from 'node:assert/strict';
import { AchievementStore, achievements, emptyProgress, parseProgress, productIds } from '../src/app/features/undocumented/achievements.ts';
import { PROJECTS_DATA } from '../src/app/components/data/projectsData.ts';
import { DialogueController, chooseRarity, dialogueRegistry, projectTrigger } from '../src/app/features/undocumented/dialogue.ts';
import { BurstDetector, KonamiDetector, ShakeDetector, konami } from '../src/app/features/undocumented/detectors.ts';
import { bubblePosition } from '../src/app/features/undocumented/placement.ts';
import { executeCommand, publicCommands, secretCommands } from '../src/app/features/undocumented/commands.ts';
import { TAGLINE, config } from '../src/app/features/undocumented/config.ts';
import { notFoundHeadline } from '../src/app/features/undocumented/notFoundContent.ts';
import { readFileSync } from 'node:fs';

test('exactly eight achievements validate minimal versioned storage and recover corruption',()=>{
  assert.equal(achievements.length,8);for(const raw of [null,'bad','{}','{"version":2}','null'])assert.deepEqual(parseProgress(raw),emptyProgress());
  const state=parseProgress(JSON.stringify({version:1,unlocked:{'hello-world':{unlockedAt:1},unknown:{unlockedAt:2},'dark-side':{unlockedAt:'bad'}},exploredProjects:['notako','notako','private'],discoveredSecrets:['legacy','unknown'],retro:true,preferences:{dialogue:false,notifications:'no'}}));
  assert.deepEqual(Object.keys(state.unlocked),['hello-world']);assert.deepEqual(state.exploredProjects,['notako']);assert.deepEqual(state.discoveredSecrets,['legacy']);assert.equal(state.retro,true);assert.equal(state.preferences.dialogue,false);assert.equal(state.preferences.notifications,true);
});
test('achievement conditions, simultaneous unlocks, duplicate prevention, reset, preferences and memory fallback',()=>{
  const store=new AchievementStore();store.init();assert.ok(store.unlock('hello-world'));assert.equal(store.unlock('hello-world'),false);store.unlock('no-mouse-needed');assert.equal(Object.keys(store.state.unlocked).length,2);
  store.project('notako');store.project('notedbro');store.project('private');store.project('dolphub');store.project('notchako');store.project('fnz-swarm');assert.equal(store.state.unlocked['shipped-happens'],undefined);store.project('tbp-ph');assert.ok(store.state.unlocked['shipped-happens']);assert.equal(store.state.exploredProjects.length,4);
  store.secret('ordinary');assert.equal(store.state.unlocked['professional-overthinker'],undefined);store.secret('legacy');assert.equal(store.state.retro,true);assert.ok(store.state.unlocked['professional-overthinker']);
  store.preference('notifications',false);assert.equal(store.notifications.length,0);store.unlock('personal-space');assert.equal(store.notifications.length,0);store.reset();assert.deepEqual(store.state,emptyProgress());
  store.sync(JSON.stringify({...emptyProgress(),unlocked:{'source-curious':{unlockedAt:5}}}));assert.ok(store.state.unlocked['source-curious']);
});
test('storage access, quota failures and persisted readback use minimal schema',()=>{
  let saved='';Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved,setItem:(_key:string,value:string)=>{saved=value;}}});
  const a=new AchievementStore();a.init();a.unlock('read-everything');const b=new AchievementStore();b.init();assert.ok(b.state.unlocked['read-everything']);assert.equal(saved.includes('history'),false);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('blocked');}});const c=new AchievementStore();assert.doesNotThrow(()=>c.init());assert.doesNotThrow(()=>c.unlock('dark-side'));assert.ok(c.state.unlocked['dark-side']);delete (globalThis as {localStorage?:unknown}).localStorage;
});
test('dialogue weighted boundaries and 100000 uniform samples respect rarity',()=>{
  assert.deepEqual([0,.649,.65,.899,.9,.989,.99,.999].map(n=>chooseRarity(()=>n)),['common','common','uncommon','uncommon','rare','rare','legendary','legendary']);
  const counts={common:0,uncommon:0,rare:0,legendary:0};for(let i=0;i<100000;i++)counts[chooseRarity(()=>i/100000)]++;assert.deepEqual(counts,{common:65000,uncommon:25000,rare:9000,legendary:1000});
});
test('dialogue cooldown, probabilistic gating, session novelty and trigger coverage',()=>{
  const c=new DialogueController();assert.equal(c.choose('hover',0,{},()=>.99),null);const first=c.choose('click',100,{},()=>0)!;assert.ok(first);assert.equal(c.choose('click',200,{},()=>0),null);assert.equal(c.choose('hover',201,{},()=>0),null);assert.equal(c.choose('click',60101,{},()=>0)?.id===first.id,false);
  const forced=new DialogueController();const ids=new Set<string>();for(let i=0;i<10;i++){const line=forced.choose('click',i,{force:true,rarity:'common'},()=>0);if(line){assert.equal(ids.has(line.id),false);ids.add(line.id);}}assert.equal(ids.size,6);
  for(const trigger of new Set(dialogueRegistry.map(d=>d.trigger)))assert.ok(new DialogueController().choose(trigger,0,{force:true,rarity:'common'},()=>0));
});
test('safe bubble placements reject content, out-of-view and insufficient space',()=>{
  const viewport={x:10,y:80,width:500,height:400};const bit={x:200,y:250,width:80,height:80};const p=bubblePosition(bit,200,60,viewport,[])!;assert.ok(p);assert.ok(p.x>=10&&p.y>=80&&p.x+p.width<=510);assert.equal(bubblePosition(bit,200,60,viewport,[viewport]),null);assert.equal(bubblePosition(bit,800,60,viewport,[]),null);
});
test('Konami sequence, timeout, wrong sequence, bursts and intentional shake',()=>{
  const k=new KonamiDetector();for(const [i,key] of konami.entries())assert.equal(k.key(key,i*100),i===konami.length-1);k.key('ArrowUp',0);k.key('ArrowUp',6000);assert.equal(k.index,1);k.key('x',6100);assert.equal(k.index,0);
  const burst=new BurstDetector(5,10000);for(let i=0;i<4;i++)assert.equal(burst.add(i*100),false);assert.equal(burst.add(500),true);assert.equal(burst.add(11000),false);
  const shake=new ShakeDetector();shake.start(20,0);for(let i=0;i<8;i++)assert.equal(shake.move(20+i,100),false);for(const [i,x] of [50,10,50,10,50].entries())assert.equal(shake.move(x,200+i*100),i===4);shake.start(0,0);assert.equal(shake.move(40,2000),false);
});
test('all public and secret commands are simulated, dynamic data and explicit destinations',()=>{
  for(const command of Object.keys(publicCommands))assert.equal(typeof executeCommand(command).text,'string');for(const command of Object.keys(secretCommands))assert.equal(executeCommand(command).secret,command);
  assert.match(executeCommand('projects').text,/01 \/ Notchako[\s\S]*02 \/ Notako[\s\S]*03 \/ FNZ-Swarm[\s\S]*04 \/ TBP PH/);assert.ok(!executeCommand('projects').text.includes('Dolphub'));assert.equal(executeCommand('open dolphub').route,'/projects/dolphub');assert.equal(executeCommand('open notchako').route,'/projects/notchako');assert.equal(executeCommand('open notako').route,'/projects/notako');assert.equal(executeCommand('open github').route,'https://github.com/fnzh-i');
  assert.equal(executeCommand('theme dark').theme,'dark');assert.equal(executeCommand('theme reset').theme,'system');assert.equal(executeCommand('theme retro').action,undefined);
  for(const input of ['open javascript:alert(1)','open https://evil.example','open //evil.example','<img src=x onerror=alert(1)>','$(touch /tmp/unsafe)','eval(alert(1))','constructor','__proto__','open notako && rm -rf /'])assert.equal(executeCommand(input).route,undefined);
  assert.equal(config.easterEggs.hiddenProject,false);assert.equal(executeCommand('open /experiments').route,undefined);
});
test('404 probabilities and approved source signature stay separate from SEO',()=>{
  assert.match(notFoundHeadline(0),/^404\./);assert.match(notFoundHeadline(.6),/supposed/);assert.equal(notFoundHeadline(.8),'Works on my machine.');assert.match(notFoundHeadline(.95),/Somewhere/);
  assert.equal(TAGLINE,'Professionally engineered. Questionably documented.');const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/<!--\s+You inspected the source\./);assert.equal(html.includes(TAGLINE),false);
});

test('context dialogue never interrupts a deliberate visitor reaction and recovers to presence',()=>{const controller=new BitController();controller.react('wink',10,900,true,'visitor');assert.equal(controller.react('happy',20,1000,false,'context'),false);assert.equal(controller.resolve(30,'listening'),'wink');assert.equal(controller.resolve(911,'listening'),'listening');});

test('Shipped Happens follows the featured deck, not a hardcoded product list',()=>{
  assert.deepEqual(productIds,PROJECTS_DATA.filter(project=>project.featured).map(project=>project.id));
  assert.deepEqual(productIds,['notchako','notako','fnz-swarm','tbp-ph']);
  assert.match(achievements.find(a=>a.id==='shipped-happens')!.description,/all featured case studies/);
  // Earlier progress on projects moved to the archive is preserved; only the current featured set is required to unlock.
  assert.deepEqual(parseProgress(JSON.stringify({version:1,unlocked:{},exploredProjects:['notako','dolphub','notedbro']})).exploredProjects,['notako','notedbro','dolphub']);
});
test('Notchako has one restrained BIT dialogue set that reuses cooldowns and rarity',()=>{
  assert.equal(projectTrigger('notchako'),'notchako');assert.equal(projectTrigger('notako'),'project');assert.equal(projectTrigger('dolphub'),'project');
  const lines=dialogueRegistry.filter(d=>d.trigger==='notchako'&&(d.rarity==='common'||d.rarity==='uncommon')).map(d=>d.text);
  assert.deepEqual(lines,['Finally, another rounded rectangle.','The notch has officially been employed.','Professionally engineered. Effortlessly unbothered.',"We're both very good at being unnecessarily expressive."]);
  assert.ok(dialogueRegistry.filter(d=>d.trigger==='notchako').every(d=>d.expression==='wink'));
  const controller=new DialogueController();
  assert.ok(controller.choose('notchako',100000,{},()=>0));
  // A second selection inside the global or trigger cooldown stays silent, as for every trigger.
  assert.equal(controller.choose('notchako',100000+config.dialogue.globalCooldownMs+1,{},()=>0),null);
  assert.equal(controller.choose('project',100000+1000,{},()=>0),null);
  assert.ok(controller.choose('notchako',100000+config.dialogue.triggerCooldownMs+1,{},()=>0));
});
