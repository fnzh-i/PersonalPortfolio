import {useCallback,useEffect,useRef,type RefObject} from 'react';
import {resolveGuideContext,routeGuideContext,type GuideContext} from './bitGuideRegistry';
import {achievementStore} from './achievements';
import {emit,isEditing} from './events';

import {GuideSession,guideTiming} from './guideSession';
export function guideAtViewport(pathname:string,automatic=false):GuideContext|null{
  if(document.querySelector('.route-loading'))return null;
  const root=document.getElementById('main-content');
  const header=(document.querySelector('.nav-bar')??document.querySelector('.site-header'))?.getBoundingClientRect().bottom??0;
  const height=window.visualViewport?.height??innerHeight;
  const line=header+(height-header)*.42;
  const choices=[...document.querySelectorAll<HTMLElement>('[data-bit-context]')].flatMap(el=>{
    if(el.closest('[hidden],[inert],[aria-hidden="true"]')||!el.checkVisibility({visibilityProperty:true}))return [];
    const id=el.dataset.bitContext;
    const ctx=id?resolveGuideContext(pathname,id):null;
    if(!ctx||automatic&&ctx.automatic===false)return [];
    const r=el.getBoundingClientRect(),visible=Math.min(height,r.bottom)-Math.max(header,r.top);
    if(r.width<=0||r.height<=0||visible<Math.min(48,r.height*.3))return [];
    const distance=line<r.top?r.top-line:line>r.bottom?line-r.bottom:0;
    // Prefer a meaningful narrower region containing the reading line over its long parent.
    return [{ctx,score:distance+Math.min(r.height,height*3)*.012+Math.abs(r.top-line)*.004}];
  });
  choices.sort((a,b)=>a.score-b.score);
  if(choices[0])return choices[0].ctx;
  return root?.children.length&&scrollY<100?routeGuideContext(pathname):null;
}
const blocked=()=>document.hidden||isEditing(document.activeElement)||!!document.querySelector('dialog[open],[role="dialog"],[role="menu"],[data-dragging="true"]')||!!document.documentElement.dataset.undocumentedOpen;
export default function useBitGuide(pathname:string,routeKey:string,dock:RefObject<HTMLDivElement|null>,disabled:boolean){
  const session=useRef(new GuideSession());
  const current=useCallback(()=>guideAtViewport(pathname)??routeGuideContext(pathname),[pathname]);
  useEffect(()=>{
    if(disabled)return;
    let timer=0,disposed=false,offered='',attempts=0,lastOffer=-Infinity;
    const schedule=(delay:number=guideTiming.dwellMs)=>{clearTimeout(timer);if(!disposed&&!document.hidden)timer=window.setTimeout(tick,delay);};
    const tick=()=>{
      if(disposed||blocked()||!achievementStore.state.preferences.dialogue||!achievementStore.state.preferences.guide)return;
      const el=dock.current,ctx=guideAtViewport(pathname,true);
      if(!ctx||!el){if(document.querySelector('.route-loading'))schedule(guideTiming.retryMs);return;}
      el.dataset.guideContext=ctx.id;
      if(el.dataset.travel!=='resting'||el.dataset.scrollState==='fast'||el.dataset.scrollState==='moving'||getComputedStyle(el).visibility==='hidden'){schedule(guideTiming.retryMs);return;}
      const now=performance.now(),key=session.current.key(pathname,ctx.id);
      const wait=session.current.delay(now);
      if(wait>0){schedule(wait+20);return;}
      if(!session.current.eligible(pathname,ctx.id,now))return;
      if(offered!==key){offered=key;attempts=0;}
      if(attempts>=4)return;
      if(now-lastOffer<guideTiming.retryMs){schedule(guideTiming.retryMs);return;}
      attempts++;lastOffer=now;
      emit({type:'speech',kind:'guide',id:key,text:ctx.overview,expression:ctx.expression,expiresAt:now+1700,onShown:()=>{
        if(disposed)return;
        session.current.record(pathname,ctx.id,performance.now());clearTimeout(timer);
      }});
      schedule(1800);
    };
    const refresh=()=>{offered='';attempts=0;schedule();};
    const scroll=()=>{attempts=0;offered='';schedule();};
    const observer=new MutationObserver(records=>{
      if(records.some(r=>!(r.target instanceof Element&&r.target.closest('.bit-motion-viewport,.bit-guide-surface,.bit-spatial-debug'))))refresh();
    });
    const root=document.getElementById('main-content');if(root)observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','inert','aria-hidden','data-bit-context']});
    const focus=()=>{if(!blocked())schedule();};
    const visibility=()=>{clearTimeout(timer);if(!document.hidden)refresh();};
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',refresh);window.addEventListener('pageshow',refresh);
    document.addEventListener('focusin',focus);document.addEventListener('visibilitychange',visibility);document.addEventListener('bit:project',refresh);
    const unsub=achievementStore.subscribe(refresh);
    schedule();
    return()=>{disposed=true;clearTimeout(timer);observer.disconnect();unsub();window.removeEventListener('scroll',scroll);window.removeEventListener('resize',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('focusin',focus);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('bit:project',refresh);};
  },[pathname,routeKey,dock,disabled]);
  return current;
}
