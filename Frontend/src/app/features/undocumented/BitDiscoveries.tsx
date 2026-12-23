import { useEffect, useRef, useState } from 'react';
import { emit } from './events';
let discoveriesRevealed=false;
let deliberatePresses=0;
export default function BitDiscoveries(){
  const [revealed,setRevealed]=useState(discoveriesRevealed);
  useEffect(()=>{
    const press=(event:MouseEvent)=>{
      if(!event.isTrusted||event.defaultPrevented||!(event.target instanceof Element)||!event.target.closest('.bit-companion .bit-button')||discoveriesRevealed)return;
      deliberatePresses++;
      if(deliberatePresses>=3){discoveriesRevealed=true;setRevealed(true);}
    };
    const companion=document.querySelector<HTMLElement>('.bit-companion');
    let keyboard=false;
    const key=(event:KeyboardEvent)=>{if(event.isTrusted&&['Tab','Enter',' '].includes(event.key)){keyboard=true;if(companion?.contains(document.activeElement))companion.dataset.keyboardFocus='true';}};
    const pointer=()=>{keyboard=false;if(companion)delete companion.dataset.keyboardFocus;};
    const focus=(event:FocusEvent)=>{if(!companion)return;if(keyboard&&event.target instanceof Node&&companion.contains(event.target))companion.dataset.keyboardFocus='true';else delete companion.dataset.keyboardFocus;};
    document.addEventListener('click',press);document.addEventListener('keydown',key);document.addEventListener('pointerdown',pointer);document.addEventListener('focusin',focus);
    return()=>{document.removeEventListener('click',press);document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',pointer);document.removeEventListener('focusin',focus);if(companion)delete companion.dataset.keyboardFocus;};
  },[]);
  const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const place=()=>{
      const popover=root.current?.querySelector<HTMLElement>('.bit-discovery-menu');if(!popover)return;
      popover.style.removeProperty('transform');popover.dataset.side='above';
      const header=(document.querySelector('.nav-bar')??document.querySelector('.site-header'))?.getBoundingClientRect().bottom??0;
      if(popover.getBoundingClientRect().top<header+8)popover.dataset.side='below';
      const r=popover.getBoundingClientRect(),dx=Math.max(8-r.left,Math.min(0,innerWidth-r.right-8));
      if(dx)popover.style.transform='translateX('+dx+'px)';
    };
    const frame=requestAnimationFrame(place);
    const dismiss=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
    document.addEventListener('pointerdown',dismiss);window.addEventListener('resize',place);window.addEventListener('scroll',place,{passive:true});
    return()=>{cancelAnimationFrame(frame);document.removeEventListener('pointerdown',dismiss);window.removeEventListener('resize',place);window.removeEventListener('scroll',place);};
  },[open]);
  if(!revealed)return null;
  return <div ref={root} className="bit-discoveries" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);root.current?.querySelector('button')?.focus();}}}>
    <button type="button" className="bit-discovery-toggle" aria-label="BIT discoveries" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>···</button>
    {open&&<div className="bit-discovery-menu" role="group" aria-label="BIT discoveries">{(['Shell','Achievements','Release notes'] as const).map((label,i)=><button type="button" key={label} onClick={()=>{setOpen(false);if(i===0)emit({type:'terminal',source:'bit'});else emit({type:'panel',panel:i===1?'achievements':'changelog'});}}>{label}</button>)}</div>}
  </div>;
}
