import { useEffect, useRef } from 'react';
import { scanSpatialMap } from '../../components/mascot/spatial/scanner';
import { overlaps } from '../../components/mascot/bitMovement';
import { achievements } from './achievements';
import type { AchievementId } from './achievements';
import { emit } from './events';
export default function AchievementToast({id,count,onOpen}:{id:AchievementId;count:number;onOpen:()=>void}){
  const ref=useRef<HTMLButtonElement>(null);const unlocked=achievements.find(a=>a.id===id)!;
  useEffect(()=>{
    const node=ref.current!;let timer=0;
    const place=()=>{
      node.style.visibility='hidden';const map=scanSpatialMap();const r=node.getBoundingClientRect(),v=map.viewport;
      const bit=document.querySelector('.bit-companion')?.getBoundingClientRect();
      const obstacles=[...map.hard,...map.restricted,...(bit?[{x:bit.x-6,y:bit.y-12,width:bit.width+12,height:bit.height+24}]:[])];
      const candidates=[{x:v.x+v.width-r.width,y:v.y+v.height-r.height},{x:v.x,y:v.y+v.height-r.height},{x:v.x+v.width-r.width,y:v.y},{x:v.x,y:v.y}];
      const safe=map.blocked?undefined:candidates.find(p=>r.width<=v.width&&r.height<=v.height&&!obstacles.some(o=>overlaps({...p,width:r.width,height:r.height},o)));
      if(safe){node.style.right='auto';node.style.bottom='auto';node.style.left=`${safe.x}px`;node.style.top=`${safe.y}px`;node.style.visibility='visible';}
      document.dispatchEvent(new Event('bit:spatial-refresh'));
    };
    const schedule=()=>{node.style.visibility='hidden';clearTimeout(timer);timer=window.setTimeout(place,180);};
    place();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
    return()=>{clearTimeout(timer);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);document.dispatchEvent(new Event('bit:spatial-refresh'));};
  },[id]);
  return <button ref={ref} type="button" className="achievement-toast" style={{visibility:'hidden'}} onClick={()=>{onOpen();emit({type:'panel',panel:'achievements'});}}><span className="eyebrow">ACHIEVEMENT UNLOCKED</span><strong>{unlocked.icon} {unlocked.title}</strong><span>{unlocked.description}</span><span className="eyebrow">{String(count).padStart(2,'0')} / 08 · View collection ↗</span></button>;
}
