import { useEffect, useRef, type RefObject } from "react";
import { activeSectionAt } from "../../hooks/useActiveSection";
import { anchorPoint, AnchorStability, bitAnchors, bitNavigation, chooseAnchor, type BitAnchorId, type RegisteredBitAnchor } from "./bitAnchors";
import { BitJump, jumpCurve, neutralLocomotion, type Locomotion } from "./bitJump";
import { overlaps, type Box, type Curve, type Point } from "./bitMovement";
import type { BitHandle } from "./BitMascot";

type CachedAnchor=RegisteredBitAnchor;
const movedBox=(b:Box):Box=>({...b,y:b.y-scrollY,x:b.x-scrollX});
function rect(node:Element,documentCoordinates=false):Box{
  const b=node.getBoundingClientRect();return{x:b.left+(documentCoordinates?scrollX:0),y:b.top+(documentCoordinates?scrollY:0),width:b.width,height:b.height};
}
function occupiedAreas(element:HTMLElement):Box[]{
  const occupied:Box[]=[];
  for(const node of document.querySelectorAll('h1,h2,h3,p,li,figcaption,label,.eyebrow,a,button,input,select,summary,.site-header,.mobile-nav,.scroll-rail')){
    if(element.contains(node)||node.closest('[inert],[aria-hidden="true"],.sr-only')||(node.closest('.scroll-rail')&&!node.matches('a,button,.scroll-rail')))continue;
    const b=rect(node);if(b.y+b.height<80||b.y>innerHeight||!b.width||!b.height||!node.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue;
    if(node.matches('a,button,input,select,summary,.site-header,.mobile-nav,.scroll-rail')){occupied.push(b);continue;}
    const range=document.createRange();range.selectNodeContents(node);
    for(const r of range.getClientRects())if(r.width&&r.height)occupied.push({x:r.left-3,y:r.top-3,width:r.width+6,height:r.height+6});
  }
  return occupied;
}
function clearPoint(p:Point,size:number,obstacles:Box[],header:number){
  if(p.x<12||p.x+size>innerWidth-12||p.y<header+10||p.y+size>innerHeight-12)return false;
  const box={x:p.x+size*.06-5,y:p.y+size*.06-5,width:size*.92+10,height:size*.92+10};
  return !obstacles.some(o=>overlaps(box,o));
}
function routeClear(curves:Curve[],size:number,obstacles:Box[],header:number){
  for(const curve of curves)for(let i=0;i<=40;i++){
    const t=i/40,s=1-t,p={x:s*s*s*curve.from.x+3*s*s*t*curve.c1.x+3*s*t*t*curve.c2.x+t*t*t*curve.to.x,y:s*s*s*curve.from.y+3*s*s*t*curve.c1.y+3*s*t*t*curve.c2.y+t*t*t*curve.to.y};
    if(!clearPoint(p,size,obstacles,header))return false;
  }
  return true;
}
function planJump(jump:BitJump,to:Point,size:number,obstacles:Box[],header:number):Curve[]{
  const from=jump.position,distance=Math.hypot(to.x-from.x,to.y-from.y),duration=Math.max(350,Math.min(650,300+distance*.35));
  const height=Math.min(110,Math.max(24,distance*.22));
  const candidates=[1,.55,.25].map(multiplier=>[jumpCurve(from,to,jump.velocity,duration,height*multiplier)]);
  for(const route of candidates)if(routeClear(route,size,obstacles,header))return route;
  // Corridors are transient flight paths, never resting locations.
  for(const x of [12,innerWidth-size-12]){
    const a={x,y:from.y},b={x,y:to.y},tangent=Math.sign(to.y-from.y)*Math.min(40,Math.abs(to.y-from.y)/4);
    const route:Curve[]=[
      {from:{...from},c1:{x:from.x+jump.velocity.x*duration/9,y:from.y+jump.velocity.y*duration/9},c2:{x,y:a.y-tangent},to:a},
      {from:a,c1:{x,y:a.y+tangent},c2:{x,y:b.y-tangent},to:b},
      {from:b,c1:{x,y:b.y+tangent},c2:{...to},to:{...to}},
    ];
    if(routeClear(route,size,obstacles,header))return route;
  }
  // Keep motion continuous if the viewport has no completely clear corridor.
  // Endpoints are always checked, and pointer events stay disabled in flight.
  return candidates.toSorted((a,b)=>{
    const cost=(route:Curve[])=>{let sum=0;for(const c of route)for(let i=0;i<=20;i++){const t=i/20,s=1-t,p={x:s*s*s*c.from.x+3*s*s*t*c.c1.x+3*s*t*t*c.c2.x+t*t*t*c.to.x,y:s*s*s*c.from.y+3*s*s*t*c.c1.y+3*s*t*t*c.c2.y+t*t*t*c.to.y};if(!clearPoint(p,size,obstacles,header))sum++;}return sum;};return cost(a)-cost(b);
  })[0];
}

export default function useBitMovement(ref:RefObject<HTMLDivElement|null>,pathname:string,disabled:boolean,paused:boolean,locomotionRef:RefObject<Locomotion>,handleRef:RefObject<BitHandle|null>){
  const retained=useRef({position:{x:0,y:0},initialized:false});
  useEffect(()=>{
    const element=ref.current;if(!element||disabled)return;
    const viewport=element.parentElement!,media=matchMedia('(prefers-reduced-motion: reduce)');
    const jump=new BitJump(retained.current.position),navigator=new AnchorStability();
    let initialized=retained.current.initialized,disposed=false,dirty=true,cache:CachedAnchor[]=[];
    let header=81,frame=0,scheduled=0,stabilityTimer=0,layoutTimer=0,selectionTimer=0,lastSelection=-Infinity;
    let activeId:BitAnchorId|null=null,lastPhase='resting';
    let sectionStarts:{id:string;top:number}[]=[],documentHeight=0;
    const observed=new Set<HTMLElement>();
    let preferredSection:string|null=null,obstacles:Box[]=[],size=80;
    const reduced=()=>paused||media.matches;
    const draw=()=>{
      jump.position.x=Math.max(12,Math.min(innerWidth-size-12,jump.position.x));
      jump.position.y=Math.max(header+12,Math.min(innerHeight-size-12,jump.position.y));
      element.style.opacity='1';element.style.transform=`translate3d(${jump.position.x}px,${jump.position.y-header}px,0)`;
      element.style.visibility='visible';
    };
    const measure=()=>{
      dirty=false;
      header=document.querySelector('.nav-bar')?.getBoundingClientRect().height??81;
      viewport.style.top=`${header}px`;
      if(!observed.size)resize.observe(document.getElementById('top')!);
      sectionStarts=[...document.querySelectorAll<HTMLElement>('[data-scroll-label]')].map(s=>({id:s.id,top:s.getBoundingClientRect().top+scrollY}));
      documentHeight=document.documentElement.scrollHeight;
      cache=bitAnchors.flatMap(def=>{
        const anchor=document.querySelector<HTMLElement>(`[data-bit-anchor="${def.id}"]`);if(!anchor)return [];
        const section=document.getElementById(def.sectionId);if(!section)return [];
        const region='row' in def?anchor.closest<HTMLElement>('article')!:section;
        if(def.id==='technical-capabilities-heading'){
          const title=section.querySelector('h2')!,heading=anchor.parentElement!;
          if(innerWidth>=768){
            const t=rect(title),h=rect(heading),range=document.createRange();range.selectNodeContents(title);const ink=range.getBoundingClientRect();
            const left=`${ink.right-h.x+8}px`,top=`${t.y-h.y+(t.height-80)/2-8}px`;
            if(anchor.style.left!==left)anchor.style.left=left;
            if(anchor.style.top!==top)anchor.style.top=top;
            if(anchor.style.right!=='auto')anchor.style.right='auto';
          }else for(const key of ['left','right','top'])if(anchor.style.getPropertyValue(key))anchor.style.removeProperty(key);
        }
        const bounds=rect(anchor,true),regionBounds=rect(region,true);
        if(!observed.has(region)){resize.observe(region);intersection.observe(region);observed.add(region);}
        return [{id:def.id,sectionId:def.sectionId,expression:def.expression,element:anchor,region,bounds,regionBounds,enabled:bounds.width>0&&bounds.height>0}];
      });
    };
    const finish=()=>{
      if(!activeId)return;
      const expression=cache.find(a=>a.id===activeId)?.expression;
      if(expression&&expression!=='idle')handleRef.current?.context(expression,1100);
    };
    const animateJump=(time:number)=>{
      frame=0;if(disposed||document.hidden)return;
      locomotionRef.current=jump.sample(time);element.dataset.jumpPhase=jump.phase;
      element.dataset.travel=jump.phase==='resting'?'resting':'jumping';draw();
      if(jump.phase==='resting'){
        if(lastPhase!=='resting')finish();lastPhase='resting';schedule();
      }else{lastPhase=jump.phase;frame=requestAnimationFrame(animateJump);}
    };
    const land=(landing:CachedAnchor,now:number,immediate=false)=>{
      const bounds=movedBox(landing.bounds);
      const compact=innerWidth<768&&!['selected-work-home','portrait','404'].includes(landing.id);
      size=landing.id==='404'?(innerWidth<=600?180:210):compact?48:innerWidth<=600?64:80;
      const target=anchorPoint(bounds,size);
      obstacles=occupiedAreas(element);
      if(!clearPoint(target,size,obstacles,header)){
        // Try only other points inside this same section-relative safe rectangle.
        const alternatives=landing.id==='selected-work-home'?[]:[{x:bounds.x+8,y:bounds.y+8},{x:bounds.x+bounds.width-size-8,y:bounds.y+bounds.height-size-8}];
        const alternate=alternatives.find(p=>clearPoint(p,size,obstacles,header));
        if(alternate){target.x=alternate.x;target.y=alternate.y;}
        else{
          // Keep BIT visible while the desired section landing is outside view.
          // Hold in the same anchor column until a valid landing comes into view.
          let hold=initialized?{...jump.position}:{x:Math.max(16,Math.min(innerWidth-size-16,target.x)),y:Math.max(header+16,Math.min(innerHeight-size-16,target.y))};
          if(!clearPoint(hold,size,obstacles,header)){
            const x=Math.max(16,Math.min(innerWidth-size-16,target.x));
            for(let y=header+16;y<innerHeight-size-16;y+=20)if(clearPoint({x,y},size,obstacles,header)){hold={x,y};break;}
          }
          element.style.setProperty('--bit-size',`${size}px`);element.dataset.holding='true';element.dataset.placement=activeId??landing.id;element.dataset.section=landing.sectionId;
          if(!initialized){jump.rest(hold);initialized=true;element.dataset.travel='resting';element.dataset.jumpPhase='resting';}
          else if(jump.phase==='resting'&&Math.hypot(hold.x-jump.position.x,hold.y-jump.position.y)>16){jump.start(hold,now,{height:.5,speed:1.25});element.dataset.travel='jumping';frame=requestAnimationFrame(animateJump);}
          draw();
          return;
        }
      }
      element.style.setProperty('--bit-size',`${size}px`);element.dataset.placement=landing.id;element.dataset.section=landing.sectionId;
      element.dataset.contextual='true';element.dataset.peek='false';element.dataset.holding='false';
      const same=activeId===landing.id;
      if(same&&jump.phase!=='resting'&&Math.hypot(target.x-jump.target.x,target.y-jump.target.y)<1)return;
      if(same&&['observing','anticipating','airborne'].includes(jump.phase)){
        jump.retarget(target,now);
        for(const curve of jump.curves)for(const key of ['from','c1','c2','to'] as const){curve[key].x=Math.max(12,Math.min(innerWidth-size-12,curve[key].x));curve[key].y=Math.max(header+12,Math.min(innerHeight-size-12,curve[key].y));}
        return;
      }
      if(same&&jump.phase==='resting'&&Math.hypot(target.x-jump.position.x,target.y-jump.position.y)<1){draw();return;}
      activeId=landing.id;
      cancelAnimationFrame(frame);frame=0;
      if(!initialized||reduced()||immediate){jump.rest(target);locomotionRef.current=neutralLocomotion();element.dataset.travel='resting';element.dataset.jumpPhase='resting';initialized=true;draw();if(!same)finish();return;}
      const route=planJump(jump,target,size,obstacles,header);
      for(const curve of route)for(const key of ['from','c1','c2','to'] as const){curve[key].x=Math.max(12,Math.min(innerWidth-size-12,curve[key].x));curve[key].y=Math.max(header+12,Math.min(innerHeight-size-12,curve[key].y));}
      handleRef.current?.look(Math.sign(target.x-jump.position.x));
      jump.start(target,now,{},route);element.dataset.travel='jumping';element.dataset.jumpPhase=jump.phase;
      frame=requestAnimationFrame(animateJump);
    };
    const place=()=>{
      scheduled=0;if(disposed||document.hidden)return;lastSelection=performance.now();
      if(dirty)measure();
      const visible=cache.map(a=>({...a,regionBounds:movedBox(a.regionBounds)}));
      // Reuse the rail's section-start selector; row selection below adds a reading region.
      preferredSection=activeSectionAt(sectionStarts,scrollY,innerHeight,documentHeight,header,preferredSection);
      const next=chooseAnchor(visible,innerHeight,header,activeId);
      const now=performance.now(),selected=navigator.update(next,now,!initialized||reduced());
      element.dataset.readingSection=preferredSection??pathname;
      if(next!==selected){clearTimeout(stabilityTimer);stabilityTimer=window.setTimeout(schedule,bitNavigation.stabilityMs+5);}
      const landing=cache.find(a=>a.id===selected);
      if(landing){land(landing,now);return;}
      if(pathname!=='/'){
        // Internal pages use their own heading whitespace, never browser-edge roaming.
        const heading=document.querySelector<HTMLElement>('.page-heading');
        if(heading){const b=rect(heading);const point={x:b.x+b.width-96,y:b.y+20};obstacles=occupiedAreas(element);size=innerWidth<=600?48:80;if(clearPoint(point,size,obstacles,header)){
          element.style.setProperty('--bit-size',`${size}px`);element.dataset.placement='route-heading';
          if(!initialized||reduced()||Math.hypot(point.x-jump.position.x,point.y-jump.position.y)<1){jump.rest(point);locomotionRef.current=neutralLocomotion();element.dataset.travel='resting';initialized=true;draw();}
          else if(jump.phase==='resting'){jump.start(point,now);element.dataset.travel='jumping';frame=requestAnimationFrame(animateJump);}
          return;
        }}
      }
      if(initialized)draw();
    };
    function schedule(){
      if(disposed||document.hidden||scheduled||selectionTimer)return;
      const remaining=48-(performance.now()-lastSelection);
      if(remaining>0){selectionTimer=window.setTimeout(()=>{selectionTimer=0;schedule();},remaining);return;}
      scheduled=requestAnimationFrame(place);
    }
    const invalidate=()=>{dirty=true;clearTimeout(layoutTimer);layoutTimer=window.setTimeout(schedule,32);};
    const scroll=()=>{schedule();};
    const windowResize=()=>{header=document.querySelector('.nav-bar')?.getBoundingClientRect().height??81;viewport.style.top=`${header}px`;if(initialized)draw();invalidate();};
    const visibility=()=>{cancelAnimationFrame(frame);frame=0;if(document.hidden){locomotionRef.current=neutralLocomotion();jump.rest(jump.position);}else{dirty=true;initialized=false;schedule();}};
    const intersection=new IntersectionObserver(schedule,{threshold:[0,.25,.5,1]});
    const resize=new ResizeObserver(invalidate);
    const mutation=new MutationObserver(invalidate);mutation.observe(document.getElementById('main-content')!,{childList:true,subtree:true});
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',windowResize);document.addEventListener('visibilitychange',visibility);media.addEventListener('change',invalidate);document.fonts.addEventListener('loadingdone',invalidate);
    void document.fonts.ready.then(()=>{if(!disposed)invalidate();});
    place();
    return()=>{retained.current={position:{...jump.position},initialized};disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(scheduled);clearTimeout(stabilityTimer);clearTimeout(layoutTimer);clearTimeout(selectionTimer);intersection.disconnect();resize.disconnect();mutation.disconnect();window.removeEventListener('scroll',scroll);window.removeEventListener('resize',windowResize);document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',invalidate);document.fonts.removeEventListener('loadingdone',invalidate);locomotionRef.current=neutralLocomotion();};
  },[ref,pathname,disabled,paused,locomotionRef,handleRef]);
}
