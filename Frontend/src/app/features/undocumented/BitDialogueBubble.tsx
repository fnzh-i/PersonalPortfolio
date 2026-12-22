import {useEffect,useRef,useState} from 'react';
import type {BitHandle} from '../../components/mascot/BitMascot';
import type {Expression} from '../../components/mascot/bitEngine';
import {scanSpatialMap} from '../../components/mascot/spatial/scanner';
import {bubblePosition} from './placement';
import {subscribe,isEditing,type Interaction} from './events';
import {achievementStore} from './achievements';
import {DialogueController} from './dialogue';
import {config} from './config';

type Speech=Extract<Interaction,{type:'speech'}>;
type VisibleLine={id:string;text:string;expression:Expression;durationMs:number;kind:'adaptive'|'guide'|'request'|'incidental';onShown?:()=>void};
const priority={incidental:0,guide:1,adaptive:2,request:3};
const blocked=()=>document.hidden||isEditing(document.activeElement)||!!document.documentElement.dataset.undocumentedOpen||!!document.querySelector('dialog[open],[role="dialog"],[role="tooltip"],[role="menu"],[data-dragging="true"]');
const enabled=()=>config.dialogue.enabled&&achievementStore.state.preferences.dialogue;
export default function BitDialogueBubble({handleRef,dock,routeKey}:{handleRef:React.RefObject<BitHandle|null>;dock:React.RefObject<HTMLDivElement|null>;routeKey:string}){
  const [line,setLine]=useState<VisibleLine|null>(null);
  const bubble=useRef<HTMLDivElement>(null),controller=useRef(new DialogueController()),lastShown=useRef(-Infinity);
  const displayed=useRef<string|null>(null);
  useEffect(()=>{
    let timer=0,retry=0,lastScroll=-Infinity;let current:VisibleLine|null=null,pending:Speech|null=null,disposed=false;
    const dismiss=()=>{clearTimeout(timer);current=null;displayed.current=null;setLine(null);};
    const show=(next:VisibleLine)=>{
      dismiss();current=next;setLine(next);
      timer=window.setTimeout(dismiss,next.durationMs);
    };
    const tryPending=()=>{
      clearTimeout(retry);retry=0;
      if(disposed||!pending)return;
      const event=pending,now=performance.now();
      if(now>=event.expiresAt||!enabled()||event.kind==='guide'&&!achievementStore.state.preferences.guide){pending=null;return;}
      const ready=dock.current?.dataset.travel==='resting'&&dock.current.dataset.scrollState!=='fast'&&now-lastScroll>=220;
      if(blocked()||!ready||(current&&(event.kind==='guide'||priority[current.kind]>=priority[event.kind]))||event.kind==='guide'&&now-lastShown.current<8000){retry=window.setTimeout(tryPending,200);return;}
      pending=null;
      show({id:event.id,text:event.text,expression:event.expression,durationMs:Math.min(6000,Math.max(3000,3000+event.text.length*22)),kind:event.kind,onShown:event.onShown});
    };
    const scroll=()=>{lastScroll=performance.now();dismiss();if(pending?.kind==='guide')pending=null;};
    const unsubscribe=subscribe(event=>{
      if(event.type==='reaction'){
        if(event.action==='sleep'){handleRef.current?.sleep();handleRef.current?.context('sleeping',12000);}
        else if(event.action==='wake'){handleRef.current?.wake();handleRef.current?.context('waking',800);}
        else if(achievementStore.state.preferences.animations||event.expression!=='excited')handleRef.current?.context(event.expression,1200);
        return;
      }
      if(event.type==='speech'){
        if(!enabled()||event.kind==='guide'&&!achievementStore.state.preferences.guide)return;
        if(current?.id===event.id||pending?.id===event.id)return;
        if(!pending||priority[event.kind]>=priority[pending.kind])pending=event;
        tryPending();return;
      }
      if(event.type!=='dialogue'||!enabled()||blocked()||performance.now()-lastScroll<500)return;
      if((current||pending||performance.now()-lastShown.current<8000)&&!event.force)return;
      const picked=controller.current.choose(event.trigger,Date.now(),event);
      if(picked){if(event.force){pending=null;clearTimeout(retry);}show({...picked,kind:event.force?'request':'incidental'});}
    });
    const suppress=()=>{if(blocked()||!enabled()){pending=null;clearTimeout(retry);dismiss();}else if(!achievementStore.state.preferences.guide){if(current?.kind==='guide')dismiss();if(pending?.kind==='guide')pending=null;}};
    const visibility=()=>{if(document.hidden){pending=null;dismiss();clearTimeout(retry);}};
    const observer=new MutationObserver(suppress);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-undocumented-open']});
    const unsubPrefs=achievementStore.subscribe(suppress);
    document.addEventListener('focusin',suppress);document.addEventListener('visibilitychange',visibility);window.addEventListener('scroll',scroll,{passive:true});
    return()=>{disposed=true;unsubscribe();unsubPrefs();observer.disconnect();clearTimeout(timer);clearTimeout(retry);setLine(null);displayed.current=null;document.removeEventListener('focusin',suppress);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('scroll',scroll);};
  },[handleRef,dock,routeKey]);
  useEffect(()=>{
    if(!line||!bubble.current)return;
    const node=bubble.current;
    let map=scanSpatialMap(),dirty=false,lastLayout="";
    const place=()=>{
      const companion=dock.current,bit=companion?.getBoundingClientRect();
      if(!bit||!companion||blocked()||!enabled()||getComputedStyle(companion).visibility==='hidden'||line.kind==='guide'&&companion.dataset.travel!=='resting'){node.style.visibility='hidden';lastLayout='';return;}
      if(dirty){map=scanSpatialMap();dirty=false;lastLayout='';}
      const layout=[bit.x,bit.y,bit.width,bit.height].map(v=>Math.round(v*2)).join(':');
      if(layout===lastLayout)return;lastLayout=layout;
      const obstacles=[...map.hard,...map.restricted];
      let position=null;
      // A short line may fit beside a perch only at a narrower wrapped width.
      // Recalculate its actual height for each candidate; no unsafe fallback.
      if(!map.blocked){
        const maxWidth=Math.min(264,map.viewport.width);
        for(const width of [...new Set([maxWidth,230,200,176,150].filter(w=>w<=maxWidth))]){
          node.style.maxWidth=width+'px';
          const r=node.getBoundingClientRect();
          position=bubblePosition({x:bit.left,y:bit.top,width:bit.width,height:bit.height},r.width,r.height,map.viewport,obstacles);
          if(position)break;
        }
      }
      node.style.visibility=position?'visible':'hidden';
      if(position){
        node.style.left=position.x+'px';node.style.top=position.y+'px';
        node.dataset.side=position.y+position.height<=bit.top?'above':position.y>=bit.bottom?'below':position.x+position.width<=bit.left?'left':'right';
        node.style.setProperty('--bit-bubble-arrow-x',Math.max(12,Math.min(position.width-18,bit.left+bit.width/2-position.x-3))+'px');
        node.style.setProperty('--bit-bubble-arrow-y',Math.max(10,Math.min(position.height-12,bit.top+bit.height/2-position.y-3))+'px');
        if(displayed.current!==line.id){
          displayed.current=line.id;lastShown.current=performance.now();line.onShown?.();
          const expression=companion.querySelector('svg')?.dataset.expression;
          if(line.kind==='incidental'||line.kind==='request'||line.kind==='guide'&&expression==='idle'&&companion.dataset.placement!=='portrait')handleRef.current?.context(line.expression,line.kind==='guide'?900:line.durationMs);
        }
      }
    };
    place();
    const invalidate=()=>{dirty=true;place();};
    const observer=new ResizeObserver(invalidate);observer.observe(document.body);
    const mutations=new MutationObserver(records=>{if(records.some(r=>!(r.target instanceof Element&&r.target.closest('.bit-motion-viewport,.bit-spatial-debug,.bit-guide-surface'))))dirty=true;});
    const root=document.getElementById('main-content');if(root)mutations.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','inert','aria-expanded','data-dragging']});
    const timer=window.setInterval(place,100);window.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('resize',invalidate);
    return()=>{clearInterval(timer);observer.disconnect();mutations.disconnect();window.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('resize',invalidate);};
  },[line,dock,handleRef]);
  return line?<div ref={bubble} className="bit-dialogue" data-bit-ignore="true" data-speech-kind={line.kind} data-speech-id={line.id}>{line.text}</div>:null;
}
