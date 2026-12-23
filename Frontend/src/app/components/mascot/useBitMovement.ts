import { useEffect, useRef, type RefObject } from 'react';
import { activeSectionAt } from '../../hooks/useActiveSection';
import { anchorPoint, AnchorStability, bitAnchors, anchorDecision, type BitAnchorId } from './bitAnchors';
import { BitJump, jumpCurve, neutralLocomotion, type Locomotion } from './bitJump';
import type { Box, Curve, Point } from './bitMovement';
import { achievementStore } from '../../features/undocumented/achievements';
import type { Expression } from './bitEngine';
import type { BitHandle } from './BitMascot';
import { clip, centerInBox, contactAnchorPoint, contactTravel, destinations, envelope, envelopeMargins, occupancy, policy, safe, sizes, spatialConfig, trajectorySafe, type Candidate } from './spatial/geometry';
import { box, scanSpatialMap, type SpatialMap } from './spatial/scanner';
import type { SpatialDebugFrame } from './spatial/BitSpatialDebugOverlay';

type Zone={id:BitAnchorId;sectionId:string;expression:Expression;element:HTMLElement;region:HTMLElement};
export default function useBitMovement(ref:RefObject<HTMLDivElement|null>,pathname:string,disabled:boolean,paused:boolean,locomotionRef:RefObject<Locomotion>,handleRef:RefObject<BitHandle|null>){
  const retained=useRef<Point>({x:0,y:0});
  useEffect(()=>{
    const element=ref.current;if(!element||disabled)return;
    const viewport=element.parentElement!,media=matchMedia('(prefers-reduced-motion: reduce)'),jump=new BitJump(retained.current),stability=new AnchorStability();
    let zones:Zone[]=[],map:SpatialMap|null=null,dirty=true,disposed=false,initialized=false,frame=0,scheduled=0,computeTimer=0,stabilityTimer=0,uncertaintyTimer=0,autonomous=false;
    let activeId:BitAnchorId|null=null,reading:string|null=null,size=80,lastMove=-Infinity,lastInput=performance.now(),lastCompute=-Infinity,reason='mount';
    let debugSize:number|null=null,debugCandidate:number|null=null;
    let attachment:{region:HTMLElement;dx:number;dy:number}|null=null;
    // While travelling, the actual box stays ordinary-sized. The validated
    // enlarged Contact landing belongs to a separate, interruptible plan.
    let contactLanding:{point:Point;size:number}|null=null;
    let fast=false,settled=true,uncertainSince:number|null=null,uncertain=false;
    let layoutDirty=true;
    let preference=achievementStore.state.preferences.animations;
    const visited:Point[]=[],observed=new Set<HTMLElement>();
    const reduced=()=>paused||media.matches||!preference;
    const obstacles=(id:BitAnchorId|null=activeId)=>map?[...map.hard.filter(b=>id!=='portrait'||!map!.perch.includes(b)),...map.restricted]:[];
    const reset=()=>{contactLanding=null;cancelAnimationFrame(frame);frame=0;jump.rest(jump.position);locomotionRef.current=neutralLocomotion();element.dataset.travel='resting';element.dataset.jumpPhase='resting';};
    const setUncertain=(active:boolean)=>{
      if(active===uncertain)return;uncertain=active;element.dataset.anchorUncertain=String(active);
      document.dispatchEvent(new CustomEvent('bit:anchor-uncertain',{detail:{active}}));
    };
    const clearUncertainty=()=>{clearTimeout(uncertaintyTimer);uncertaintyTimer=0;uncertainSince=null;setUncertain(false);};
    const hide=()=>{reset();clearUncertainty();element.style.visibility='hidden';element.dataset.holding='true';attachment=null;initialized=false;activeId=null;};
    const draw=()=>{
      element.style.transform=`translate3d(${jump.position.x}px,${jump.position.y}px,0)`;
      element.style.visibility='visible';element.style.opacity='1';
      element.dataset.jumpPhase=jump.phase;element.dataset.travel=jump.phase==='resting'?'resting':'jumping';
    };
    const context=()=>{if(!activeId||element.dataset.holding==='true'||fast||uncertain)return;const expression=zones.find(z=>z.id===activeId)?.expression;if(expression&&expression!=='idle')handleRef.current?.context(expression,1100);};
    const animate=(now:number)=>{
      frame=0;if(disposed||document.hidden)return;
      // Geometry is refreshed by events, never scanned in the animation loop.
      if(dirty)schedule();
      locomotionRef.current=jump.sample(now);
      // A route may become invalid after scrolling, resizing or a modal mutation.
      // Overflight allows ordinary content, never restricted regions or unsafe viewport bounds.
      const airborne=jump.phase==='airborne'||jump.phase==='observing'||jump.phase==='anticipating';
      const valid=map&&!map.blocked&&safe(jump.position,size,map.viewport,airborne&&element.dataset.pathValidated==='overflight'?map.restricted:obstacles());
      if(!valid){hide();schedule();return;}
      if(jump.phase==='resting'&&contactLanding){
        const landing=contactLanding;contactLanding=null;
        // Growth is permitted only at the still-safe final slot. All smaller
        // centered boxes fit inside the final, checked envelope.
        const zone=zones.find(z=>z.id==='contact-final');
        if(map&&!dirty&&!map.blocked&&activeId==='contact-final'&&zone&&sizes(innerWidth,zone.id,box(zone.element)).includes(landing.size)&&safe(landing.point,landing.size,clip(box(zone.region),map.viewport),obstacles())){
          size=landing.size;jump.rest(landing.point);element.dataset.resizing='direct';element.style.setProperty('--bit-size',`${size}px`);
        }else{activeId=null;attachment=null;element.dataset.holding='true';element.dataset.placement='holding';dirty=true;}
      }
      draw();
      if(jump.phase==='resting'){context();schedule();}else frame=requestAnimationFrame(animate);
    };
    const measure=()=>{
      const start=performance.now();
      if(layoutDirty){zones=bitAnchors.flatMap<Zone>(def=>{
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
      if(pathname!=='/'){
        const seen=new Set<string>();
        for(const marker of document.querySelectorAll<HTMLElement>('#main-content [data-bit-context]')){
          const key=(marker.dataset.bitContext||marker.id).trim();
          if(!key||seen.has(key)||marker.closest('[hidden],[inert],[data-bit-restricted]'))continue;
          seen.add(key);
          const section=marker.closest<HTMLElement>('[data-scroll-label][id]')??marker;
          if(!observed.has(marker)){resize.observe(marker);intersection.observe(marker);observed.add(marker);}
          zones.push({id:`context:${key}`,sectionId:section.id||key,expression:'curious',element:marker,region:marker});
        }
      }
      for(const old of observed)if(!old.isConnected||!zones.some(z=>z.region===old)){resize.unobserve(old);intersection.unobserve(old);observed.delete(old);}
      layoutDirty=false;}
      map=scanSpatialMap();dirty=false;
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
      const available=map.viewport;
      const visible=zones.map(z=>({...z,regionBounds:box(z.region),enabled:box(z.element).width>0}));
      const sections=[...document.querySelectorAll<HTMLElement>('[data-scroll-label]')].map(s=>({id:s.id,top:box(s).y+scrollY}));
      reading=activeSectionAt(sections,scrollY,innerHeight,document.documentElement.scrollHeight,available.y,reading);
      element.dataset.readingSection=reading??pathname;
      // Secondary semantic regions only compete when an explicit anchor is not eligible.
      const explicit=visible.filter(z=>!z.id.startsWith('context:'));
      const explicitDecision=anchorDecision(explicit,innerHeight,available.y,stability.active);
      const semantic=visible.filter(z=>z.id.startsWith('context:'));
      const line=available.y+(innerHeight-available.y)*.45;
      // Nested context markers are not independent competing anchors. Prefer a
      // readable child at the activation line over its containing section.
      const specific=semantic.filter(z=>!semantic.some(child=>child!==z&&z.region.contains(child.region)&&child.enabled&&child.regionBounds.y<=line&&child.regionBounds.y+child.regionBounds.height>=line));
      const decision=explicitDecision.id?explicitDecision:anchorDecision(specific,innerHeight,available.y,stability.active);
      const next=decision.id;
      const ambiguous=initialized&&!fast&&!reduced()&&decision.ambiguous;
      if(ambiguous){
        uncertainSince??=now;
        if(now-uncertainSince>=220)setUncertain(true);
        else if(!uncertaintyTimer)uncertaintyTimer=window.setTimeout(()=>{uncertaintyTimer=0;schedule();},Math.max(1,220-(now-uncertainSince)));
      }else clearUncertainty();
      const id=fast?stability.active:stability.update(ambiguous&&stability.active?stability.active:next,now,!initialized||reduced());
      clearTimeout(stabilityTimer);stabilityTimer=0;
      if(!fast&&stability.pending)stabilityTimer=window.setTimeout(()=>{stabilityTimer=0;schedule();},stability.nextWake(now)+5);
      const requested=zones.find(z=>z.id===next),holdingIntent=fast||ambiguous;
      element.dataset.requestedPlacement=requested?.id??'route-heading';
      element.dataset.scrollFast=String(fast);
      const focusHeld=element.contains(document.activeElement);
      const contactOversize=size>80&&(activeId==='contact-final'||element.dataset.section==='contact');
      // A fast/ambiguous hold must not carry the special Contact size into
      // another section. Center-preserving contraction keeps the same focus.
      if(contactOversize&&(holdingIntent||focusHeld&&requested?.id!=='contact-final')&&jump.phase==='resting'){
        const point=centerInBox(jump.position,size,80);
        if(safe(point,80,available,obstacles(null))){
          reset();jump.rest(point);size=80;activeId=null;attachment=null;
          element.style.setProperty('--bit-size','80px');element.dataset.resizing='direct';
          element.dataset.placement='holding';element.dataset.holding='true';element.dataset.navigationMode='fallback';draw();
        }
      }
      // Focus is an intentional interaction, not an ambiguous destination.
      // Preserve an existing safe perch (including the approved portrait surface)
      // so the discovery/guide trigger and its keyboard focus don't move.
      if(focusHeld&&initialized&&jump.phase==='resting'&&safe(jump.position,size,available,obstacles(activeId))){
        draw();return;
      }
      const zone=holdingIntent||focusHeld&&initialized?undefined:zones.find(z=>z.id===id);
      const obs=obstacles(zone?.id??null);
      if(requested?.region.hasAttribute('data-bit-restricted')){hide();return;}
      if(zone?.region.hasAttribute('data-bit-restricted')){hide();return;}
      let region=holdingIntent||focusHeld&&initialized?available:clip(zone?box(zone.region):box(document.querySelector('.page-heading')??document.getElementById('main-content')!),available);
      const mode=zone?policy(zone.id):'fallback',same=zone?.id===activeId;
      const contact=zone?.id==='contact-final',slot=zone?box(zone.element):undefined;
      const anchorAt=(n:number)=>slot?(contact?contactAnchorPoint(slot,n):anchorPoint(slot,n)):{x:region.x+region.width-100,y:region.y+24};
      const allowed=sizes(innerWidth,zone?.id??'route',contact?slot:undefined);
      const preferred=anchorAt(allowed[0]);
      let grid=occupancy(region,map.hard,spatialConfig.cell,map.restricted,zone?[box(zone.element)]:[]);
      let selected:Candidate|null=null,candidates:Candidate[]=[],holdingFallback=holdingIntent||focusHeld&&initialized;
      if(import.meta.env.DEV&&debugSize&&mode!=='locked'&&allowed.includes(debugSize))allowed.splice(0,allowed.indexOf(debugSize));
      // Retain a safe chosen size until it becomes invalid; avoid resize oscillation.
      if(same&&!debugSize&&allowed.includes(contactLanding?.size??size)&&(!contact||!settled)){const retainedSize=contactLanding?.size??size;allowed.splice(allowed.indexOf(retainedSize),1);allowed.unshift(retainedSize);}
      // Hold the live presentation or its already validated destination during
      // ambiguous/fast intervals, without pretending that it is an anchor.
      if(holdingFallback){
        if(jump.phase!=='resting')locomotionRef.current=jump.sample(now);
        if(initialized&&safe(jump.position,size,available,obs))selected={point:{...jump.position},size,score:1,source:'current'};
        else if(initialized&&safe(jump.target,size,available,obs))selected={point:{...jump.target},size,score:1,source:'current'};
      }
      // An attached perch follows only after checking current, refreshed geometry.
      if(!holdingFallback&&same&&attachment&&jump.phase==='resting'&&zone&&attachment.region===zone.region&&(!explore||!settled)&&debugCandidate===null&&!debugSize&&(!contact||!settled||size===allowed[0])){
        const b=box(attachment.region),point=mode==='locked'||contact?anchorAt(size):{x:b.x+attachment.dx,y:b.y+attachment.dy};
        const travel=Math.hypot(point.x-jump.position.x,point.y-jump.position.y);
        if(travel>.5&&travel<=24&&safe(point,size,region,obs)){
          jump.rest(point);draw();selected={point,size,score:1,source:'current'};
        }
      }
      for(const proposedSize of selected?[]:allowed){
        const point=anchorAt(proposedSize);
        if(mode!=='dynamic'&&safe(point,proposedSize,region,obs)){selected={point,size:proposedSize,score:1,source:'anchor'};break;}
        if(mode==='locked')break;
        if(contact&&proposedSize>80)continue; // Enlargement is reserved for the measured inward slot alone.
        candidates=destinations(grid,proposedSize,obs,jump.position,preferred,visited);
        if(candidates.length){selected=candidates[0];break;}
      }
      if(!selected&&zone&&mode!=='locked'){
        // Dense mobile rows share a responsive fallback in their own section.
        const section=zone.id.startsWith('context:')?(zone.region.parentElement?.closest<HTMLElement>('[data-bit-context]')??document.getElementById(zone.sectionId)):document.getElementById(zone.sectionId);
        if(section&&section!==zone.region){
          region=clip(box(section),available);grid=occupancy(region,map.hard,spatialConfig.cell,map.restricted);
          for(const proposedSize of allowed){
            if(contact&&proposedSize>80)continue;
            candidates=destinations(grid,proposedSize,obs,jump.position,preferred,visited);
            if(candidates.length){selected=candidates[0];break;}
          }
        }
      }
      if(!selected&&initialized){
        // While a locked perch is outside view, hold in verified visible space.
        // This is a transition fallback, never an autonomous replacement perch.
        const point=jump.phase==='resting'?jump.position:jump.target;
        if(safe(point,size,available,obs))selected={point:{...point},size,score:1,source:'current'};
        else{
          const fallbackGrid=occupancy(available,map.hard,spatialConfig.cell,map.restricted);
          for(const proposedSize of [...new Set([size,...sizes(innerWidth,'fallback')])]){
            if(contactOversize&&proposedSize>80)continue;
            const alternatives=destinations(fallbackGrid,proposedSize,obs,jump.position,preferred,visited);
            if(alternatives.length){selected=alternatives[0];break;}
          }
        }
        holdingFallback=!!selected;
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
      if(!selected){
        // An offscreen anchor is not a request to disappear. Keep the live pose
        // through section hysteresis only while clear; dense content hides it safely.
        if(initialized&&safe(jump.position,size,available,obs)){reset();draw();activeId=null;attachment=null;element.dataset.holding='true';element.dataset.placement='holding';}
        else hide();
        debug(zone,region,grid,candidates,null,[],[],now);return;
      }
      const target=selected.point,newSize=selected.size,placedId=holdingFallback?null:zone?.id??null;
      if(holdingFallback&&selected.source==='current'&&Math.hypot(target.x-jump.position.x,target.y-jump.position.y)<1){
        reset();activeId=null;attachment=null;draw();element.dataset.placement='holding';element.dataset.holding='true';element.dataset.navigationMode='fallback';
        debug(zone,region,grid,candidates,selected,[],[],now);return;
      }
      // Ignore small target drift during flight unless the old landing is no
      // longer safe. On settled geometry exact locked-anchor offsets still win.
      const plannedTarget=contactLanding?.point??jump.target,plannedSize=contactLanding?.size??size;
      const distanceToTarget=Math.hypot(target.x-plannedTarget.x,target.y-plannedTarget.y);
      const samePlacement=placedId===activeId&&element.dataset.holding===String(holdingFallback);
      const unchanged=initialized&&samePlacement&&plannedSize===newSize&&(distanceToTarget<1||!reduced()&&jump.phase!=='resting'&&distanceToTarget<8&&safe(plannedTarget,plannedSize,region,obs));
      if(unchanged&&(!reduced()||jump.phase==='resting')){
        if(jump.phase!=='resting'){if(!frame)frame=requestAnimationFrame(animate);}else draw();
        element.dataset.holding=String(holdingFallback);
        debug(zone,region,grid,candidates,selected,jump.curves,[],now);return;
      }
      // Sample presentation state before redirecting; never restart at the old anchor.
      if(jump.phase!=='resting')locomotionRef.current=jump.sample(now);
      const transfer=(placedId==='contact-final'||activeId==='contact-final'||contactOversize||contactLanding!==null)&&(size>80||newSize>80);
      const flight=transfer?contactTravel(jump.position,size,target,newSize):{size:newSize,from:jump.position,to:target};
      const routeSize=transfer?flight.size:Math.max(size,newSize);
      const distance=Math.hypot(flight.to.x-flight.from.x,flight.to.y-flight.from.y);
      const retarget=samePlacement&&jump.phase!=='resting';
      const duration=retarget?jump.retargetDuration(now):Math.max(350,Math.min(650,300+distance*.35));
      const routes=[1,.55,.2,0,-.5].map(h=>jumpCurve(flight.from,flight.to,jump.velocity,duration,Math.min(110,Math.max(24,distance*.22))*h));
      const rejected=routes.filter(c=>!trajectorySafe(c,routeSize,available,obs));
      let route=routes.find(c=>!rejected.includes(c));
      const collisionClear=!!route;
      if(!route&&!explore&&!manual){
        // Scroll transitions are decorative overflight, as in the original rig.
        // Safe landings remain mandatory; pointer input is disabled in flight.
        const {side,top,bottom}=envelopeMargins(flight.size);
        const bound=(p:Point)=>({x:Math.max(available.x+side,Math.min(available.x+available.width-flight.size-side,p.x)),y:Math.max(available.y+top,Math.min(available.y+available.height-flight.size-bottom,p.y))});
        const curve=jumpCurve(flight.from,flight.to,jump.velocity,duration,Math.min(70,Math.max(24,distance*.16)));
        curve.c1=bound(curve.c1);curve.c2=bound(curve.c2);
        if(trajectorySafe(curve,flight.size,available,map.restricted))route=curve;
      }
      if(initialized&&!reduced()&&!route){
        // If the source still fits, retain it rather than teleport across a
        // restricted corridor. If resize made it impossible, use safe recovery.
        if(safe(jump.position,size,available,obs)){
          reset();activeId=null;attachment=null;element.dataset.pathValidated='blocked';element.dataset.holding='true';element.dataset.placement='holding';draw();return;
        }
        if(safe(jump.position,size,available,map.restricted)){hide();return;}
      }
      cancelAnimationFrame(frame);frame=0;activeId=placedId;
      const animated=initialized&&!reduced()&&!!route&&distance>=1;
      element.dataset.resizing=!transfer&&same&&jump.phase==='resting'&&safe(target,Math.max(size,newSize),region,obs)?'smooth':'direct';
      // Apply the full box only after a safe Contact landing. Shrink a departing
      // large rig around its current center before starting the next flight.
      if(animated&&transfer){
        jump.shift(flight.from.x-jump.position.x,flight.from.y-jump.position.y);
        size=flight.size;
        contactLanding=newSize>size?{point:{...target},size:newSize}:null;
      }else{contactLanding=null;size=newSize;}
      element.dataset.pathValidated=collisionClear?'true':route?'overflight':'direct';
      element.style.setProperty('--bit-size',`${size}px`);element.dataset.placement=holdingFallback?'holding':zone?.id??'route-heading';element.dataset.section=zone?.sectionId??pathname;element.dataset.navigationMode=holdingFallback?'fallback':mode;element.dataset.holding=String(holdingFallback);element.dataset.contextual='true';
      attachment=zone&&!holdingFallback?{region:zone.region,dx:target.x-box(zone.region).x,dy:target.y-box(zone.region).y}:null;
      // No unsafe animation fallback: use a brief fade for a safe direct relocation.
      if(!animated){
        reset();jump.rest(target);draw();context();
      }else{
        handleRef.current?.look(Math.sign(flight.to.x-jump.position.x));
        if(retarget){jump.retarget(flight.to,now,route!);}else jump.start(flight.to,now,{},route);
        draw();frame=requestAnimationFrame(animate);
      }
      initialized=true;lastMove=now;visited.push({...target});if(visited.length>8)visited.shift();
      debug(zone,region,grid,candidates,selected,route?[route]:[],rejected,now);
    };
    function schedule(){
      if(disposed||document.hidden||scheduled||computeTimer)return;
      scheduled=requestAnimationFrame(()=>{scheduled=0;const remaining=60-(performance.now()-lastCompute);if(remaining>0){computeTimer=window.setTimeout(()=>{computeTimer=0;schedule();},remaining);return;}place();});
    }
    const invalidate=(event?:Event)=>{reason=event?.type??'layout';dirty=true;layoutDirty=true;schedule();};
    const scroll=()=>{
      lastInput=performance.now();reason='scroll';dirty=true;schedule();
    };
    const scrollState=(event:Event)=>{
      const detail=(event as CustomEvent<{fast:boolean;settled:boolean;direction:number}>).detail;
      if(!detail)return;
      const holdFast=detail.fast||(fast&&!detail.settled);
      const changed=fast!==holdFast||settled!==detail.settled;
      fast=holdFast;settled=detail.settled;
      if(changed){dirty=true;schedule();}
    };
    const preferenceChanged=()=>{const next=achievementStore.state.preferences.animations;if(next!==preference){preference=next;invalidate();}};
    const unsubscribe=achievementStore.subscribe(preferenceChanged);
    const input=()=>{lastInput=performance.now();};
    const debugSelection=(event:Event)=>{if(import.meta.env.DEV){debugCandidate=Number((event as CustomEvent).detail);invalidate();}};
    const debugSizing=(event:Event)=>{if(import.meta.env.DEV){debugSize=Number((event as CustomEvent).detail)||null;invalidate();}};
    const visibility=()=>{reset();if(!document.hidden)invalidate();};
    const intersection=new IntersectionObserver(()=>{dirty=true;schedule();},{threshold:[0,.25,.5,1]});
    const resize=new ResizeObserver(()=>invalidate());
    const mutation=new MutationObserver(records=>{
      if(records.some(r=>!(r.target instanceof Element&&r.target.closest('.bit-motion-viewport,.bit-spatial-debug'))))invalidate();
    });
    const root=document.getElementById('main-content');if(root){resize.observe(root);mutation.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','aria-expanded','aria-hidden','inert','data-dragging','data-bit-context','data-bit-obstacle','data-bit-restricted']});}
    const contact=document.getElementById('contact');if(contact&&!root?.contains(contact))mutation.observe(contact,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','data-bit-obstacle','data-bit-restricted']});
    mutation.observe(document.body,{childList:true});
    const nav=document.querySelector('.site-header');if(nav)mutation.observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-expanded']});
    viewport.style.inset='0';viewport.style.overflow='visible';
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('scroll',invalidate);
    document.addEventListener('bit:scroll-state',scrollState);document.addEventListener('focusout',invalidate);document.addEventListener('visibilitychange',visibility);document.addEventListener('pointerdown',input);document.addEventListener('keydown',input);document.addEventListener('bit:project',invalidate);document.addEventListener('bit:spatial-refresh',invalidate);document.addEventListener('bit:spatial-size',debugSizing);document.addEventListener('bit:spatial-select',debugSelection);document.addEventListener('toggle',invalidate,true);media.addEventListener('change',invalidate);document.fonts.addEventListener('loadingdone',invalidate);
    void document.fonts.ready.then(()=>{if(!disposed)invalidate();});
    const exploration=window.setInterval(()=>{if(!document.hidden&&!reduced()){autonomous=true;schedule();}},spatialConfig.exploreMs);
    place();
    return()=>{
      retained.current={...jump.position};disposed=true;reset();cancelAnimationFrame(scheduled);clearTimeout(computeTimer);clearTimeout(stabilityTimer);clearUncertainty();unsubscribe();clearInterval(exploration);intersection.disconnect();resize.disconnect();mutation.disconnect();
      window.removeEventListener('scroll',scroll);window.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('scroll',invalidate);document.removeEventListener('bit:scroll-state',scrollState);document.removeEventListener('focusout',invalidate);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',input);document.removeEventListener('keydown',input);document.removeEventListener('bit:project',invalidate);document.removeEventListener('bit:spatial-refresh',invalidate);document.removeEventListener('bit:spatial-size',debugSizing);document.removeEventListener('bit:spatial-select',debugSelection);document.removeEventListener('toggle',invalidate,true);media.removeEventListener('change',invalidate);document.fonts.removeEventListener('loadingdone',invalidate);
    };
  },[ref,pathname,disabled,paused,locomotionRef,handleRef]);
}
