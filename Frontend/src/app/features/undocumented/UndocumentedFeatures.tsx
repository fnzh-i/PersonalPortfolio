import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import AchievementToast from './AchievementToast';
import { achievementStore } from './achievements';
import type { AchievementId } from './achievements';
import { config } from './config';
import { emit, isEditing, subscribe } from './events';
import { BurstDetector, KonamiDetector, ShakeDetector } from './detectors';
import { projectTrigger } from './dialogue';
import './undocumented.css';
const Terminal=lazy(()=>import('./DeveloperTerminal'));
const Collections=lazy(()=>import('./Collections'));
export default function UndocumentedFeatures(){
  const [panel,setPanel]=useState<'terminal'|'achievements'|'changelog'|null>(null);
  const [toast,setToast]=useState<AchievementId|null>(null);
  const state=useSyncExternalStore(achievementStore.subscribe,achievementStore.snapshot);
  const toastTimer=useRef(0);const panelRef=useRef(panel);const {pathname}=useLocation();
  useEffect(()=>{panelRef.current=panel;},[panel]);
  useEffect(()=>{
    achievementStore.init();
    document.documentElement.dataset.undocumentedReady="true";
    const sync=(e:StorageEvent)=>{if(e.key===config.achievements.storageKey||e.key===null)achievementStore.sync(e.newValue);};
    window.addEventListener('storage',sync);
    const clicks=new BurstDetector(5,10000),themes=new BurstDetector(4,6000);
    const unsubscribe=subscribe(event=>{
      switch(event.type){
        case 'terminal':if(!config.terminal.enabled)return;setPanel('terminal');achievementStore.unlock('hello-world');if(event.source==='keyboard')achievementStore.unlock('no-mouse-needed');emit({type:'reaction',expression:'coding'});break;
        case 'panel':setPanel(event.panel);break;
        case 'project':achievementStore.project(event.id);emit({type:'dialogue',trigger:projectTrigger(event.id)});break;
        case 'theme':if(event.manual){if(event.theme==='dark')achievementStore.unlock('dark-side');if(themes.add(Date.now()))emit({type:'dialogue',trigger:'theme'});}break;
        case 'secret':achievementStore.secret(event.id);break;
        case 'collaboration':emit({type:'reaction',expression:'happy'});emit({type:'dialogue',trigger:'hire'});break;
        case 'copied':emit({type:'reaction',expression:'wink'});emit({type:'dialogue',trigger:'copy'});break;
      }
    });
    const konami=new KonamiDetector();
    const keydown=(e:KeyboardEvent)=>{
      if(!e.isTrusted||e.repeat||e.isComposing||isEditing(e.target)||panelRef.current||document.querySelector('dialog[open],[role="dialog"],[role="menu"]'))return;
      // Ctrl+Shift+K is a browser developer-tools shortcut; Alt+Shift+K avoids that conflict.
      if((e.key==='`'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)||(e.altKey&&e.shiftKey&&e.code==='KeyK')){e.preventDefault();emit({type:'terminal',source:'keyboard'});return;}
      if(config.easterEggs.enabled&&konami.key(e.key,Date.now())){emit({type:'secret',id:'konami'});emit({type:'dialogue',trigger:'konami'});}
    };
    const click=(e:MouseEvent)=>{
      if(!e.isTrusted||e.defaultPrevented||!(e.target instanceof Element))return;
      if(e.target.closest('.bit-companion .bit-button')){if(clicks.add(Date.now())){achievementStore.unlock('personal-space');emit({type:'dialogue',trigger:'click'});}return;}
      const a=e.target.closest('a');if(!a)return;
      try{const url=new URL(a.href,location.href);if(url.origin==='https://github.com'&&url.pathname.replace(/\/$/,'')==='/fnzh-i')achievementStore.unlock('source-curious');if(url.origin===location.origin&&url.pathname.startsWith('/projects/'))emit({type:'project',id:url.pathname.split('/')[2]});}catch{/* Ignore non-navigation links. */}
    };
    const project=(e:Event)=>{const id=(e as CustomEvent<{id:string}>).detail?.id;if(id)emit({type:'project',id});};
    const hover=(e:PointerEvent)=>{if(e.target instanceof Element&&e.target.closest('.bit-companion .bit-button')&&!(e.relatedTarget instanceof Node&&e.target.contains(e.relatedTarget)))emit({type:'dialogue',trigger:'hover'});};
    const offline=()=>emit({type:'dialogue',trigger:'offline'});const online=()=>emit({type:'dialogue',trigger:'online'});
    let idleTimer=0;
    const activity=()=>{clearTimeout(idleTimer);if(!document.hidden)idleTimer=window.setTimeout(()=>emit({type:'dialogue',trigger:'idle'}),config.dialogue.idleMs);};
    const visibility=()=>{clearTimeout(idleTimer);if(!document.hidden)activity();};activity();
    let lastY=scrollY,lastScroll=performance.now(),settle=0,fastDistance=0,upDistance=0,upRuns=0,upAt=0,lastDirection=0;
    const scroll=()=>{
      activity();const now=performance.now(),dy=scrollY-lastY,elapsed=now-lastScroll;lastY=scrollY;lastScroll=now;
      if(Math.abs(dy)>10&&elapsed<120&&Math.abs(dy)/Math.max(16,elapsed)>1.5)fastDistance+=Math.abs(dy);
      if(dy<0){if(lastDirection>=0)upDistance=0;upDistance-=dy;if(upDistance>=250){if(now-upAt>12000)upRuns=0;upAt=now;upRuns++;upDistance=-Infinity;}}lastDirection=Math.sign(dy);
      clearTimeout(settle);settle=window.setTimeout(()=>{if(fastDistance>800)emit({type:'dialogue',trigger:'scroll'});else if(upRuns>=3){emit({type:'dialogue',trigger:'upward'});upRuns=0;}fastDistance=0;},600);
    };
    let selectionTimer=0;
    const selection=()=>{clearTimeout(selectionTimer);selectionTimer=window.setTimeout(()=>{const selected=getSelection();if(selected&&!selected.isCollapsed&&selected.rangeCount&&!isEditing(document.activeElement)&&!panelRef.current){const r=selected.getRangeAt(0).getBoundingClientRect();if(r.width>24&&r.height>8)emit({type:'dialogue',trigger:'selection'});}},700);};
    const shake=new ShakeDetector();let shaking=false,shakeTarget:Element|null=null;
    const down=(e:PointerEvent)=>{if(e.isTrusted&&e.target instanceof Element&&e.target.closest('.bit-companion .bit-button')){shaking=true;shakeTarget=e.target.closest('.bit-button');shake.start(e.clientX,performance.now());}};
    const move=(e:PointerEvent)=>{if(shaking&&e.isTrusted&&e.buttons&&shakeTarget?.contains(e.target as Node)&&shake.move(e.clientX,performance.now())){shaking=false;emit({type:'secret',id:'shake'});emit({type:'dialogue',trigger:'shake'});}};
    const up=()=>{shaking=false;shakeTarget=null;};
    const midnight=window.setTimeout(()=>{if(new Date().getHours()<4)emit({type:'dialogue',trigger:'midnight'});},12000);
    document.addEventListener('keydown',keydown);document.addEventListener('click',click);document.addEventListener('bit:project',project);document.addEventListener('pointerover',hover);
    document.addEventListener('pointerdown',activity,{passive:true});document.addEventListener('keydown',activity);document.addEventListener('pointermove',activity,{passive:true});document.addEventListener('visibilitychange',visibility);
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('offline',offline);window.addEventListener('online',online);document.addEventListener('selectionchange',selection);
    document.addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
    return()=>{delete document.documentElement.dataset.undocumentedReady;unsubscribe();window.removeEventListener('storage',sync);document.removeEventListener('keydown',keydown);document.removeEventListener('click',click);document.removeEventListener('bit:project',project);document.removeEventListener('pointerover',hover);document.removeEventListener('pointerdown',activity);document.removeEventListener('keydown',activity);document.removeEventListener('pointermove',activity);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('scroll',scroll);window.removeEventListener('offline',offline);window.removeEventListener('online',online);document.removeEventListener('selectionchange',selection);document.removeEventListener('pointerdown',down);document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);clearTimeout(idleTimer);clearTimeout(settle);clearTimeout(selectionTimer);clearTimeout(midnight);};
  },[]);
  useEffect(()=>{
    if(pathname!=='/')return;
    const footer=document.querySelector('.site-footer');if(!footer)return;let encountered=false;
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!encountered){encountered=true;achievementStore.unlock('read-everything');emit({type:'dialogue',trigger:'footer'});}}, {threshold:.2});observer.observe(footer);return()=>observer.disconnect();
  },[pathname]);
  useEffect(()=>{
    const pump=()=>{if(panelRef.current||document.hidden||document.querySelector('dialog[open],[role="dialog"],[role="menu"]')||isEditing(document.activeElement)){toastTimer.current=window.setTimeout(pump,1000);return;}const next=achievementStore.notifications.shift();setToast(next??null);if(next)toastTimer.current=window.setTimeout(pump,4500);};
    if(!panel&&state.preferences.notifications&&achievementStore.notifications.length){toastTimer.current=window.setTimeout(pump,500);}
    return()=>{clearTimeout(toastTimer.current);setToast(null);};
  },[state,panel]);
  return <><Suspense fallback={null}>{panel==='terminal'?<Terminal onClose={()=>setPanel(null)}/>:panel?<Collections panel={panel} onClose={()=>setPanel(null)}/>:null}</Suspense>{toast&&!panel&&<AchievementToast id={toast} count={Object.keys(state.unlocked).length} onOpen={()=>setToast(null)}/>}</>;
}
