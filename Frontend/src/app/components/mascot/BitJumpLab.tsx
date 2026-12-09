import type { JamSettings } from "./bitJam";
import { useEffect, useRef, useState } from "react";
import BitMascot, { type BitHandle } from "./BitMascot";
import { bitAnchors, type BitAnchorId } from "./bitAnchors";
import { BitJump, jumpCurve, neutralLocomotion, type JumpOptions } from "./bitJump";

const destinations=bitAnchors.filter(a=>!['portrait','about-rest','404'].includes(a.id));
export default function BitJumpLab({jam}:{jam?:JamSettings}){
  const [destination,setDestination]=useState<BitAnchorId>('selected-work-home');
  const [settings,setSettings]=useState<JumpOptions>({speed:1,height:1,anticipation:.1,landing:.09,damping:26});
  const [debug,setDebug]=useState(true),[reduced,setReduced]=useState(false);
  const mapRef=useRef<HTMLDivElement>(null),avatarRef=useRef<HTMLDivElement>(null),pathRef=useRef<SVGPathElement>(null),phaseRef=useRef<HTMLSpanElement>(null);
  const locomotionRef=useRef(neutralLocomotion()),handleRef=useRef<BitHandle|null>(null);
  const controlsRef=useRef<{go:(id:BitAnchorId)=>void;reverse:()=>void;rapid:()=>void;settle:()=>void}|null>(null);
  const optionsRef=useRef({settings,reduced});
  useEffect(()=>{optionsRef.current={settings,reduced};if(reduced)controlsRef.current?.settle();},[settings,reduced]);
  useEffect(()=>{
    const map=mapRef.current!,avatar=avatarRef.current!,jump=new BitJump({x:32,y:32});
    let frame=0,last:BitAnchorId='contact-final',active:BitAnchorId='selected-work-home',disposed=false;
    const timers:ReturnType<typeof setTimeout>[]=[];
    const draw=()=>{avatar.style.transform=`translate3d(${jump.position.x}px,${jump.position.y}px,0)`;avatar.dataset.phase=jump.phase;phaseRef.current!.textContent=jump.phase;};
    const locate=(id:BitAnchorId)=>{
      const origin=map.getBoundingClientRect(),slot=map.querySelector<HTMLElement>(`[data-lab-anchor="${id}"]`)!.getBoundingClientRect();
      return{x:slot.left-origin.left+(slot.width-64)/2,y:slot.top-origin.top+(slot.height-64)/2};
    };
    const animate=(time:number)=>{
      frame=0;if(disposed||document.hidden)return;
      locomotionRef.current=jump.sample(time);draw();
      if(jump.phase!=='resting')frame=requestAnimationFrame(animate);
      else handleRef.current?.react(destinations.find(d=>d.id===active)!.expression,900);
    };
    const go=(id:BitAnchorId)=>{
      cancelAnimationFrame(frame);last=active;active=id;const target=locate(id),options=optionsRef.current;
      if(options.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches){jump.rest(target);locomotionRef.current=neutralLocomotion();draw();return;}
      const distance=Math.hypot(target.x-jump.position.x,target.y-jump.position.y),duration=Math.max(350,Math.min(650,300+distance*.35))/(options.settings.speed??1);
      const curve=jumpCurve(jump.position,target,jump.velocity,duration,Math.min(110,Math.max(24,distance*.22))*(options.settings.height??1));
      for(const key of ['c1','c2'] as const){curve[key].x=Math.max(8,Math.min(map.clientWidth-72,curve[key].x));curve[key].y=Math.max(8,Math.min(map.clientHeight-72,curve[key].y));}
      pathRef.current!.setAttribute('d',`M${curve.from.x+32} ${curve.from.y+32} C${curve.c1.x+32} ${curve.c1.y+32} ${curve.c2.x+32} ${curve.c2.y+32} ${curve.to.x+32} ${curve.to.y+32}`);
      jump.start(target,performance.now(),options.settings,curve);frame=requestAnimationFrame(animate);
    };
    controlsRef.current={go,settle:()=>{cancelAnimationFrame(frame);jump.rest(locate(active));locomotionRef.current=neutralLocomotion();draw();},reverse:()=>go(last),rapid:()=>{timers.forEach(clearTimeout);for(let i=0;i<4;i++)timers.push(setTimeout(()=>go(destinations[(i+3)%destinations.length].id),i*120));}};
    const resize=new ResizeObserver(()=>{jump.rest(locate(active));locomotionRef.current=neutralLocomotion();draw();});resize.observe(map);
    const visibility=()=>{cancelAnimationFrame(frame);frame=0;if(!document.hidden){jump.rest(locate(active));locomotionRef.current=neutralLocomotion();draw();}};
    document.addEventListener('visibilitychange',visibility);jump.rest(locate(active));draw();
    return()=>{disposed=true;cancelAnimationFrame(frame);timers.forEach(clearTimeout);resize.disconnect();document.removeEventListener('visibilitychange',visibility);controlsRef.current=null;};
  },[]);
  return <section className="bit-jump-lab" aria-labelledby="bit-jump-lab-title">
    <h2 id="bit-jump-lab-title">Jump laboratory</h2><p>Motion sandbox using the eight homepage destinations. Safe rectangles and trajectories are shown here only.</p>
    <div className="bit-jump-lab-controls">
      <label>Jump destination<select value={destination} onChange={e=>setDestination(e.target.value as BitAnchorId)}>{destinations.map(d=><option key={d.id} value={d.id}>{d.id}</option>)}</select></label>
      {([['speed','Jump speed',.5,2,.1],['height','Jump height',.4,1.5,.1],['anticipation','Anticipation compression',.04,.12,.01],['landing','Landing compression',.04,.12,.01],['damping','Recovery damping',18,34,1]] as const).map(([key,label,min,max,step])=><label key={key}>{label}<input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>setSettings(s=>({...s,[key]:Number(e.target.value)}))}/></label>)}
      <label><input type="checkbox" checked={debug} onChange={e=>setDebug(e.target.checked)}/> Show trajectories and safe rectangles</label>
      <label><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Reduced jump motion</label>
    </div>
    <div className="bit-lab-actions"><button type="button" onClick={()=>controlsRef.current?.go(destination)}>Jump to destination</button><button type="button" onClick={()=>controlsRef.current?.reverse()}>Reverse jump</button><button type="button" onClick={()=>controlsRef.current?.go('contact-final')}>Interrupt jump</button><button type="button" onClick={()=>controlsRef.current?.rapid()}>Rapid destinations</button></div>
    <p className="eyebrow">Movement phase: <span ref={phaseRef} aria-live="off">resting</span></p>
    <div ref={mapRef} className="bit-jump-map" data-debug={debug}>
      <svg className="bit-jump-path" aria-hidden="true"><path ref={pathRef}/></svg>
      {destinations.map(d=><div key={d.id} className="bit-jump-cell"><span data-lab-anchor={d.id} className="bit-jump-safe"/><span>{d.id.replace('experience-','')}</span></div>)}
      <div ref={avatarRef} className="bit-jump-avatar"><BitMascot handleRef={handleRef} locomotionRef={locomotionRef} settings={{reduced,jam}}/></div>
    </div>
  </section>;
}
