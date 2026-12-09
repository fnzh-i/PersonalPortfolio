import { useEffect, useRef, useState } from 'react';
import type { BitHandle } from '../../components/mascot/BitMascot';
import { scanSpatialMap } from '../../components/mascot/spatial/scanner';
import { bubblePosition } from './placement';
import { subscribe, isEditing } from './events';
import { achievementStore } from './achievements';
import { DialogueController, type Dialogue } from './dialogue';
import { config } from './config';
export default function BitDialogueBubble({handleRef,dock}:{handleRef:React.RefObject<BitHandle|null>;dock:React.RefObject<HTMLDivElement|null>}){
  const [dialogue,setDialogue]=useState<Dialogue|null>(null);const bubble=useRef<HTMLDivElement>(null);const controller=useRef(new DialogueController());
  useEffect(()=>{
    let timer=0,lastScroll=0;let current:Dialogue|null=null;
    const scroll=()=>{lastScroll=performance.now();setDialogue(null);current=null;};
    const unsubscribe=subscribe(event=>{
      if(event.type==='reaction'){
        if(event.action==='sleep'){handleRef.current?.sleep();handleRef.current?.context('sleeping',12000);}else if(event.action==='wake'){handleRef.current?.wake();handleRef.current?.context('waking',800);}else if(achievementStore.state.preferences.animations||event.expression!=='excited')handleRef.current?.context(event.expression,1200);return;
      }
      if(event.type!=='dialogue')return;
      const blocked=()=>document.hidden||isEditing(document.activeElement)||!!document.querySelector('dialog[open],[role="dialog"],[role="tooltip"],[role="menu"]');
      if(!config.dialogue.enabled||!achievementStore.state.preferences.dialogue||blocked()||performance.now()-lastScroll<500)return;
      if(current&&!event.force)return;
      const line=controller.current.choose(event.trigger,Date.now(),event);
      if(!line)return;
      clearTimeout(timer);current=line;setDialogue(line);
      // Context reactions recover into the existing persistent activity and use its springs.
      handleRef.current?.context(line.expression,line.durationMs);
      timer=window.setTimeout(()=>{current=null;setDialogue(null);},line.durationMs);
    });
    const suppress=()=>{if(document.hidden||isEditing(document.activeElement)||document.documentElement.dataset.undocumentedOpen){clearTimeout(timer);current=null;setDialogue(null);}};
    document.addEventListener('focusin',suppress);document.addEventListener('visibilitychange',suppress);window.addEventListener('scroll',scroll,{passive:true});
    return()=>{unsubscribe();clearTimeout(timer);document.removeEventListener('focusin',suppress);document.removeEventListener('visibilitychange',suppress);window.removeEventListener('scroll',scroll);};
  },[handleRef]);
  useEffect(()=>{
    if(!dialogue||!bubble.current)return;
    const node=bubble.current;
    let map=scanSpatialMap();
    const place=()=>{
      const bit=dock.current?.getBoundingClientRect();if(!bit){node.style.visibility='hidden';return;}
      const r=node.getBoundingClientRect();const position=map.blocked||document.hidden||document.documentElement.dataset.undocumentedOpen||isEditing(document.activeElement)?null:bubblePosition({x:bit.left,y:bit.top,width:bit.width,height:bit.height},r.width,r.height,map.viewport,[...map.hard,...map.restricted]);
      node.style.visibility=position?'visible':'hidden';if(position){node.style.left=`${position.x}px`;node.style.top=`${position.y}px`;}
    };
    place();
    // Cache obstacles; sample only BIT’s moving rectangle while a bubble is visible.
    const refresh=()=>{map=scanSpatialMap();place();};
    const observer=new ResizeObserver(refresh);observer.observe(document.body);
    const timer=window.setInterval(place,200);window.addEventListener('resize',refresh);return()=>{clearInterval(timer);observer.disconnect();window.removeEventListener('resize',refresh);};
  },[dialogue,dock]);
  return dialogue?<div ref={bubble} className="bit-dialogue" data-bit-ignore="true">{dialogue.text}</div>:null;
}
