import { useEffect, useRef, type RefObject } from 'react';
import { activeSectionAt } from '../../hooks/useActiveSection';
import { anchorPoint, AnchorStability, bitAnchors, bitNavigation, chooseAnchor, type BitAnchorId } from './bitAnchors';
import { BitJump, jumpCurve, neutralLocomotion, type Locomotion } from './bitJump';
import type { Box, Curve, Point } from './bitMovement';
import type { BitHandle } from './BitMascot';
import { clip, destinations, envelope, occupancy, policy, safe, sizes, spatialConfig, trajectorySafe, type Candidate } from './spatial/geometry';
import { box, scanSpatialMap, type SpatialMap } from './spatial/scanner';
import type { SpatialDebugFrame } from './spatial/BitSpatialDebugOverlay';

type Zone={id:BitAnchorId;sectionId:string;expression:typeof bitAnchors[number]['expression'];element:HTMLElement;region:HTMLElement};
export default function useBitMovement(ref:RefObject<HTMLDivElement|null>,pathname:string,disabled:boolean,paused:boolean,locomotionRef:RefObject<Locomotion>,handleRef:RefObject<BitHandle|null>){
  const retained=useRef<Point>({x:0,y:0});
  useEffect(()=>{
    const element=ref.current;if(!element||disabled)return;
    const viewport=element.parentElement!,media=matchMedia('(prefers-reduced-motion: reduce)'),jump=new BitJump(retained.current),stability=new AnchorStability();
    let zones:Zone[]=[],map:SpatialMap|null=null,dirty=true,disposed=false,initialized=false,frame=0,scheduled=0,timer=0,autonomous=false;
    let activeId:BitAnchorId|null=null,reading:string|null=null,size=80,lastMove=-Infinity,lastInput=performance.now(),lastCompute=-Infinity,reason='mount',mapScroll={x:scrollX,y:scrollY};
    let debugSize:number|null=null,debugCandidate:number|null=null;
    let attachment:{region:HTMLElement;dx:number;dy:number}|null=null;
    const visited:Point[]=[],observed=new Set<HTMLElement>();
    const reduced=()=>paused||media.matches;
    const obstacles=()=>map?[...map.hard,...map.restricted]:[];
    const reset=()=>{cancelAnimationFrame(frame);frame=0;jump.rest(jump.position);locomotionRef.current=neutralLocomotion();element.dataset.travel='resting';element.dataset.jumpPhase='resting';};
    const hide=()=>{reset();element.style.visibility='hidden';element.dataset.holding='true';attachment=null;initialized=false;};
    const draw=()=>{
      element.style.transform=`translate3d(${jump.position.x}px,${jump.position.y}px,0)`;
      element.style.visibility='visible';element.style.opacity='1';
      element.dataset.jumpPhase=jump.phase;element.dataset.travel=jump.phase==='resting'?'resting':'jumping';
    };
    const context=()=>{const expression=zones.find(z=>z.id===activeId)?.expression;if(expression&&expression!=='idle')handleRef.current?.context(expression,1100);};
    const animate=(now:number)=>{
      frame=0;if(disposed||document.hidden)return;
      // Geometry is refreshed by events, never scanned in the animation loop.
      if(dirty){schedule();return;}
      locomotionRef.current=jump.sample(now);draw();
      if(jump.phase==='resting'){context();schedule();}else frame=requestAnimationFrame(animate);
    };
    const measure=()=>{
      const start=performance.now();
      zones=bitAnchors.flatMap(def=>{
        const anchor=document.querySelector<HTMLElement>(`[data-bit-anchor="${def.id}"]`),section=document.getElementById(def.sectionId);
        if(!anchor||!section)return [];
        if(def.id==='technical-capabilities-heading'){
          const title=section.querySelector('h2'),heading=anchor.parentElement;
          if(title&&heading&&innerWidth>=768){
            const t=box(title),h=box(heading),range=document.createRange();range.selectNodeContents(title);const ink=range.getBoundingClientRect();
            anchor.style.left=`${ink.right-h.x+8}px`;anchor.style.top=`${t.y-h.y+(t.height-80)/2-8}px`;anchor.style.right='auto';
          }else for(const key of ['left','right','top'])anchor.style.removeProperty(key);
        }
        const region=('row' in def?anchor.closest<HTMLElement>('article'):section)??section;
        if(!observed.has(region)){resize.observe(region);intersection.observe(region);observed.add(region);}
        return [{...def,element:anchor,region}];
      });
      map=scanSpatialMap();mapScroll={x:scrollX,y:scrollY};dirty=false;
      element.dataset.scanMs=(performance.now()-start).toFixed(2);
    };
    const debug=(zone:Zone|undefined,region:Box,grid:ReturnType<typeof occupancy>,candidates:Candidate[],selected:Candidate|null,route:Curve[],rejected:Curve[],started:number)=>{
      element.dataset.computeMs=(performance.now()-started).toFixed(2);
      if(import.meta.env.DEV&&new URLSearchParams(location.search).has('bit-spatial')){
        const detail:SpatialDebugFrame={map:map!,region,grid:{...grid,cells:Array.from(grid.cells)},candidates,selected,envelope:envelope(jump.position,size),route,rejected,mode:zone?policy(zone.id):'fallback',anchor:zone?box(zone.element):null,reason,duration:performance.now()-started};
        document.dispatchEvent(new CustomEvent('bit:spatial-debug',{detail}));
      }
    };
    const place=()=>{
      scheduled=0;if(disposed||document.hidden)return;
      const now=performance.now(),explore=autonomous;autonomous=false;lastCompute=now;
      if(dirty||!map)measure();if(!map)return;
      if(map.blocked){hide();return;}
      const obs=obstacles(),available=map.viewport;
      const visible=zones.map(z=>({...z,regionBounds:box(z.region),enabled:box(z.element).width>0}));
      const sections=[...document.querySelectorAll<HTMLElement>('[data-scroll-label]')].map(s=>({id:s.id,top:box(s).y+scrollY}));
      reading=activeSectionAt(sections,scrollY,innerHeight,document.documentElement.scrollHeight,available.y,reading);
      element.dataset.readingSection=reading??pathname;
      const next=chooseAnchor(visible,innerHeight,available.y,activeId),id=stability.update(next,now,!initialized||reduced());
      if(next!==id){clearTimeout(timer);timer=window.setTimeout(schedule,bitNavigation.stabilityMs+5);}
      const zone=zones.find(z=>z.id===id);element.dataset.requestedPlacement=zone?.id??'route-heading';
      const region=clip(zone?box(zone.region):box(document.querySelector('.page-heading')??document.getElementById('main-content')!),available);
      const mode=zone?policy(zone.id):'fallback',same=zone?.id===activeId;
      const preferred=zone?anchorPoint(box(zone.element),sizes(innerWidth,zone.id)[0]):{x:region.x+region.width-100,y:region.y+24};
      const grid=occupancy(region,map.hard,spatialConfig.cell,map.restricted,zone?[box(zone.element)]:[]);
      let selected:Candidate|null=null,candidates:Candidate[]=[];
      const allowed=sizes(innerWidth,zone?.id??'route');
      if(import.meta.env.DEV&&debugSize&&mode!=='locked'&&allowed.includes(debugSize))allowed.splice(0,allowed.indexOf(debugSize));
      // Retain a safe chosen size until it becomes invalid; avoid resize oscillation.
      if(same&&!debugSize&&allowed.includes(size)){allowed.splice(allowed.indexOf(size),1);allowed.unshift(size);}
      for(const proposedSize of allowed){
        const point=zone?anchorPoint(box(zone.element),proposedSize):preferred;
        if(mode!=='dynamic'&&safe(point,proposedSize,region,obs)){selected={point,size:proposedSize,score:1,source:'anchor'};break;}
        if(mode==='locked')break;
        candidates=destinations(grid,proposedSize,obs,jump.position,preferred,visited);
        if(candidates.length){selected=candidates[0];break;}
      }
      if(import.meta.env.DEV&&debugCandidate!==null&&mode!=='locked'){selected=candidates[debugCandidate]??selected;}
      const manual=debugCandidate!==null;debugCandidate=null;
      const currentSafe=initialized&&safe(jump.position,size,region,obs);
      const sleeping=element.querySelector('svg')?.getAttribute('data-expression')==='sleeping';
      const suspended=!!document.querySelector('[data-dragging="true"]')||sleeping||reduced()||now-lastInput<4000;
      if(!manual&&mode!=='locked'&&currentSafe&&same&&jump.phase==='resting'&&selected?.source!=='anchor'){
        const currentScore=destinations(grid,size,obs,jump.position,preferred,visited).find(c=>Math.hypot(c.point.x-jump.position.x,c.point.y-jump.position.y)<20)?.score??.75;
        if(!explore||suspended||now-lastMove<spatialConfig.dwellMs||!selected||selected.score<currentScore*spatialConfig.improvement)selected={point:{...jump.position},size,score:currentScore,source:'current'};
      }
      if(!selected&&currentSafe&&mode!=='locked')selected={point:{...jump.position},size,score:1,source:'current'};
      if(!selected){hide();debug(zone,region,grid,candidates,null,[],[],now);return;}
      const target=selected.point,newSize=selected.size;
      const unchanged=initialized&&same&&size===newSize&&Math.hypot(target.x-jump.target.x,target.y-jump.target.y)<1;
      if(unchanged){
        if(jump.phase!=='resting'){
          // An invalidated old path is always checked again before continuing.
          if(!jump.curves.every(c=>trajectorySafe(c,size,available,obs))){reset();jump.rest(target);draw();}
          else if(!frame)frame=requestAnimationFrame(animate);
        }else draw();
        debug(zone,region,grid,candidates,selected,jump.curves,[],now);return;
      }
      // Sample presentation state before redirecting; never restart at the old anchor.
      if(jump.phase!=='resting')locomotionRef.current=jump.sample(now);
      const distance=Math.hypot(target.x-jump.position.x,target.y-jump.position.y),duration=Math.max(350,Math.min(650,300+distance*.35));
      const routes=[1,.55,.2,0,-.5].map(h=>jumpCurve(jump.position,target,jump.velocity,duration,Math.min(110,Math.max(24,distance*.22))*h));
      const rejected=routes.filter(c=>!trajectorySafe(c,Math.max(size,newSize),available,obs)),route=routes.find(c=>!rejected.includes(c));
      cancelAnimationFrame(frame);frame=0;activeId=zone?.id??null;
      element.dataset.resizing=safe(target,Math.max(size,newSize),region,obs)?'smooth':'direct';size=newSize;
      element.dataset.pathValidated=route?'true':'relocation';
      element.style.setProperty('--bit-size',`${size}px`);element.dataset.placement=zone?.id??'route-heading';element.dataset.section=zone?.sectionId??pathname;element.dataset.navigationMode=mode;element.dataset.holding='false';element.dataset.contextual='true';
      attachment=zone?{region:zone.region,dx:target.x-box(zone.region).x,dy:target.y-box(zone.region).y}:null;
      // No unsafe animation fallback: use a brief fade for a safe direct relocation.
      if(!initialized||reduced()||!route||distance<1||selected.source==='current'){
        reset();jump.rest(target);draw();if(initialized&&!reduced()&&distance>1)element.animate([{opacity:0},{opacity:1}],{duration:150});context();
      }else{
        handleRef.current?.look(Math.sign(target.x-jump.position.x));jump.start(target,now,{},route);draw();frame=requestAnimationFrame(animate);
      }
      initialized=true;lastMove=now;visited.push({...target});if(visited.length>8)visited.shift();
      debug(zone,region,grid,candidates,selected,route?[route]:[],rejected,now);
    };
    function schedule(){
      if(disposed||document.hidden||scheduled)return;
      scheduled=requestAnimationFrame(()=>{scheduled=0;const remaining=60-(performance.now()-lastCompute);if(remaining>0){clearTimeout(timer);timer=window.setTimeout(schedule,remaining);return;}place();});
    }
    const invalidate=(event?:Event)=>{reason=event?.type??'layout';dirty=true;schedule();};
    const scroll=()=>{
      lastInput=performance.now();reason='scroll';
      // Cached document content shifts in viewport coordinates. Fixed overlays are
      // remeasured by the next scan; no transform write is used as a geometry read.
      if(map){const dx=mapScroll.x-scrollX,dy=mapScroll.y-scrollY;map.hard=map.hard.map(b=>({...b,x:b.x+dx,y:b.y+dy}));mapScroll={x:scrollX,y:scrollY};}
      if(attachment&&jump.phase==='resting'){
        const b=box(attachment.region),target={x:b.x+attachment.dx,y:b.y+attachment.dy};
        // Hide during a scroll until fresh content geometry validates the new view.
        if(map&&safe(target,size,map.viewport,obstacles()))jump.rest(target);element.style.visibility='hidden';
      }
      invalidate();
    };
    const input=()=>{lastInput=performance.now();};
    const debugSelection=(event:Event)=>{if(import.meta.env.DEV){debugCandidate=Number((event as CustomEvent).detail);invalidate();}};
    const debugSizing=(event:Event)=>{if(import.meta.env.DEV){debugSize=Number((event as CustomEvent).detail)||null;invalidate();}};
    const visibility=()=>{reset();if(!document.hidden)invalidate();};
    const intersection=new IntersectionObserver(()=>invalidate(),{threshold:[0,.25,.5,1]});
    const resize=new ResizeObserver(()=>invalidate());
    const mutation=new MutationObserver(records=>{
      if(records.some(r=>!(r.target instanceof Element&&r.target.closest('.bit-motion-viewport,.bit-spatial-debug'))))invalidate();
    });
    const root=document.getElementById('main-content');if(root){resize.observe(root);mutation.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','aria-expanded','data-dragging','data-bit-obstacle','data-bit-restricted']});}
    const contact=document.getElementById('contact');if(contact&&!root?.contains(contact))mutation.observe(contact,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','data-bit-obstacle','data-bit-restricted']});
    mutation.observe(document.body,{childList:true});
    const nav=document.querySelector('.site-header');if(nav)mutation.observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-expanded']});
    viewport.style.inset='0';viewport.style.overflow='visible';
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('scroll',invalidate);
    document.addEventListener('visibilitychange',visibility);document.addEventListener('pointerdown',input);document.addEventListener('keydown',input);document.addEventListener('bit:project',invalidate);document.addEventListener('bit:spatial-refresh',invalidate);document.addEventListener('bit:spatial-size',debugSizing);document.addEventListener('bit:spatial-select',debugSelection);document.addEventListener('toggle',invalidate,true);media.addEventListener('change',invalidate);document.fonts.addEventListener('loadingdone',invalidate);
    void document.fonts.ready.then(()=>{if(!disposed)invalidate();});
    const exploration=window.setInterval(()=>{if(!document.hidden&&!reduced()){autonomous=true;schedule();}},spatialConfig.exploreMs);
    place();
    return()=>{
      retained.current={...jump.position};disposed=true;reset();cancelAnimationFrame(scheduled);clearTimeout(timer);clearInterval(exploration);intersection.disconnect();resize.disconnect();mutation.disconnect();
      window.removeEventListener('scroll',scroll);window.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('scroll',invalidate);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',input);document.removeEventListener('keydown',input);document.removeEventListener('bit:project',invalidate);document.removeEventListener('bit:spatial-refresh',invalidate);document.removeEventListener('bit:spatial-size',debugSizing);document.removeEventListener('bit:spatial-select',debugSelection);document.removeEventListener('toggle',invalidate,true);media.removeEventListener('change',invalidate);document.fonts.removeEventListener('loadingdone',invalidate);
    };
  },[ref,pathname,disabled,paused,locomotionRef,handleRef]);
}
