import { useEffect, useRef } from "react";
import { BitController, flatten, gazeFor, path, POSE, poseFor, Springs, type Activity, type Expression } from "./bitEngine";
import "./bit.css";
import { neutralLocomotion, type Locomotion } from "./bitJump";

export type BitSettings = { expression?:Expression; activity?:Activity; speed?:number; stiffness?:number; damping?:number; reduced?:boolean; gaze?:{x:number;y:number}; dot?:"normal"|"pulse"|"sleep"|"error" };
export type BitHandle = { react:(expression:Expression,duration?:number,force?:boolean)=>void; sleep:()=>void; wake:()=>void; look:(direction:number)=>void; context:(expression:Expression,duration?:number)=>void };
export default function BitMascot({ settings, handleRef, activity, pulse, locomotionRef, initialSleep=false, decorative=false }: {
  initialSleep?:boolean; settings?:BitSettings; handleRef?:React.RefObject<BitHandle|null>; activity?:()=>Activity;
  pulse?: (listener:()=>void)=>()=>void; locomotionRef?:React.RefObject<Locomotion>; decorative?:boolean;
}) {
  const svg=useRef<SVGSVGElement>(null);
  const options=useRef({settings,activity});
  useEffect(()=>{ options.current={settings,activity}; },[settings,activity]);
  useEffect(()=>{
    const root=svg.current!;
    const shadow=root.querySelector<SVGEllipseElement>("[data-perch-shadow]")!;
    const body=root.querySelector<SVGGElement>("[data-body]")!;
    const face=root.querySelector<SVGGElement>("[data-face]")!;
    const dot=root.querySelector<SVGCircleElement>("[data-dot]")!;
    const sleepSymbols=[...root.querySelectorAll<SVGTextElement>("[data-sleep-symbol]")];
    const eyes=[...root.querySelectorAll<SVGPathElement>("[data-eye]")];
    const extras=[...root.querySelectorAll<SVGPathElement>("[data-extra]")];
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const controller=new BitController();
    const springs=new Springs(flatten(poseFor("idle")));
    const gaze=new Springs([0,0,0]);
    const dotMotion=new Springs([0]);
    const movementPose=new Springs([1,1,0,0]);
    const movementDot=new Springs([0,0]);
    let pointer={x:0,y:0,tilt:0}, frame=0, previous=0, clock=0, lastState="", stateSince=0, inView=true;
    let nextBlink=3000+Math.random()*4000, blinkAt=-Infinity, nextGlance=20000+Math.random()*25000, glanceUntil=0;
    let contextGazeUntil=0, contextDirection=0;
    let nextPosture=15000+Math.random()*15000, postureUntil=0, soundAt=-Infinity, doubleBlink=false;
    let rect=root.getBoundingClientRect();
    let timer=0, perchSleeping=initialSleep, wakeStarted=-Infinity, wakePending=false;
    const reduced=()=>motion.matches || options.current.settings?.reduced===true;
    const react=(expression:Expression,duration=900,force=false,source:"incidental"|"visitor"|"context"="incidental")=>{controller.react(expression,clock,duration,force,source); wakeLoop();};
    const controls:BitHandle={react,context:(expression,duration=1100)=>react(expression,duration,false,"context"),look:(direction)=>{contextDirection=Math.sign(direction);contextGazeUntil=clock+900;wakeLoop();},sleep:()=>{controller.lastInteraction=clock-90001;controller.reaction=null;wakeLoop();},wake:()=>{controller.interact(clock);wakeLoop();}};
    if(handleRef) handleRef.current=controls;
    const measure=()=>{rect=root.getBoundingClientRect();};
    const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting; if(inView){measure();wakeLoop();}else stop();});
    observer.observe(root);
    const resize=new ResizeObserver(measure);resize.observe(root);
    const interact=()=>{controller.interact(clock);wakeLoop();};
    const move=(event:PointerEvent)=>{
      if(event.pointerType!=="mouse" || !inView || document.hidden) return;
      measure();
      pointer=gazeFor(event.clientX-(rect.left+rect.width/2),event.clientY-(rect.top+rect.height/2));
      // Deliberate movement counts as activity; gaze updates never schedule reactions.
      controller.interact(clock);wakeLoop();
    };
    const leave=(event?:PointerEvent)=>{if(!event || event.relatedTarget===null)pointer={x:0,y:0,tilt:0};};
    const unsubscribe=pulse?.(()=>{soundAt=clock;wakeLoop();});
    function stop(){cancelAnimationFrame(frame);clearTimeout(timer);frame=0;previous=0;}
    function wakeLoop(){clearTimeout(timer);if(!frame && inView && !document.hidden) frame=requestAnimationFrame(animateBit);}
    function animateBit(time:number){
      frame=0;
      if(!inView || document.hidden){previous=0;return;}
      const elapsed=previous?Math.min(time-previous,64):16.67; previous=time;clock+=elapsed;
      const config=options.current.settings;
      const isReduced=reduced();
      const locomotion=isReduced?neutralLocomotion():locomotionRef?.current??neutralLocomotion();
      const moving=movementPose.step([locomotion.scaleX,locomotion.scaleY,locomotion.lift,locomotion.tilt],elapsed/1000,190,locomotion.damping);
      const dotLag=movementDot.step([locomotion.dotX,locomotion.dotY],elapsed/1000,100,17);
      const resolved=controller.resolve(clock,config?.activity ?? options.current.activity?.() ?? "idle");
      const placement=root.closest<HTMLElement>('.bit-companion')?.dataset.placement;
      if(perchSleeping && placement && placement!=="portrait")perchSleeping=false;
      const wakeAge=clock-wakeStarted;
      if(wakeAge>=650 && wakePending){wakePending=false;controller.react("excited",clock,1400,true,"visitor");}
      const state=perchSleeping&&controller.reaction?.source!=="context"?"sleeping":controller.reaction ? controller.resolve(clock,config?.activity ?? options.current.activity?.() ?? "idle") : config?.expression ?? resolved;
      const asleep=state==="sleeping";
      if(state!==lastState){root.dataset.expression=state;lastState=state;stateSince=clock;}
      root.dataset.motion=isReduced?"reduced":"full";
      root.dataset.activity=controller.activity;
      const target=flatten(poseFor(state));
      const t=time/1000;
      if(!isReduced){
        if(clock>=nextBlink && !asleep){blinkAt=clock;doubleBlink=Math.random()<.1;nextBlink=clock+3000+Math.random()*4000;}
        if(clock>=nextGlance){glanceUntil=clock+900;nextGlance=clock+20000+Math.random()*25000;}
        if(clock>=nextPosture){postureUntil=clock+1500;nextPosture=clock+15000+Math.random()*15000;}
        target[POSE.scale]*=1+Math.sin(t*(asleep?1.3:1.7))*.006;
        target[POSE.tilt]+=state==="listening"?Math.sin(t*2.1)*3:clock<postureUntil?Math.sin((postureUntil-clock)/1500*Math.PI)*1.5:0;
        target[POSE.dot]+=Math.sin(t*2.1)*.025;
        if((state==="excited" || state==="happy") && controller.reaction){
          const age=clock-controller.reaction.started;
          if(age<80){target[POSE.lift]=3;target[POSE.scale]=.98;}
          else if(state==="excited")target[POSE.lift]-=Math.abs(Math.sin((age-80)/820*Math.PI*2))*2;
        }
        if(wakeAge<650){
          target[POSE.lift]+=wakeAge<90?3*Math.sin(wakeAge/90*Math.PI):-26*Math.sin((wakeAge-90)/560*Math.PI);
        }
        if(state==="error") target[POSE.tilt]+=Math.sin((clock-stateSince)*.045)*1.8*Math.max(0,1-(clock-stateSince)/360);
      }
      const b=clock-blinkAt;
      const blink=isReduced || asleep?1: b<170?1-Math.sin(b/170*Math.PI)*.94:doubleBlink && b>210 && b<380?1-Math.sin((b-210)/170*Math.PI)*.94:1;
      const wanted=locomotion.active?{x:locomotion.gazeX,y:locomotion.gazeY,tilt:0}:config?.gaze?{...config.gaze,tilt:config.gaze.x*.6}:clock<contextGazeUntil?{x:contextDirection*5,y:0,tilt:contextDirection*3}:clock<glanceUntil && pointer.x===0?{x:2.5,y:-1,tilt:1}:pointer;
      const g=gaze.step(isReduced || asleep?[0,0,0]:[wanted.x,wanted.y,wanted.tilt],elapsed/1000,220,28);
      const values=isReduced?target:springs.step(target,elapsed/1000*(config?.speed??1),config?.stiffness??190,config?.damping??26);
      if(isReduced){springs.values=[...target];springs.velocity.fill(0);}
      body.setAttribute("transform",`translate(0 ${values[POSE.lift]+(isReduced?0:moving[2])}) translate(70 70) rotate(${isReduced?0:Math.max(-12,Math.min(12,values[POSE.tilt]+g[2]+moving[3]))}) scale(${isReduced?1:moving[0]/Math.sqrt(values[POSE.scale])} ${isReduced?1:values[POSE.scale]*moving[1]}) translate(-70 -70)`);
      face.setAttribute("transform",`translate(${g[0]} ${70+g[1]}) scale(1 ${blink}) translate(0 -70)`);
      for(let i=0;i<2;i++){
        const o=i*POSE.eyeSize;
        eyes[i].setAttribute("d",path(values.slice(o,o+8)));eyes[i].setAttribute("stroke-width",String(values[o+8]));
        extras[i].setAttribute("d",path(values.slice(o+9,o+17)));extras[i].setAttribute("opacity",String(Math.max(0,Math.min(1,values[o+17]))));
      }
      const impulse=isReduced?0:Math.max(0,1-(clock-soundAt)/240);
      const grounded=initialSleep && placement==="portrait" && !locomotion.active;
      const height=Math.max(0,-values[POSE.lift]);
      shadow.setAttribute("opacity",String(grounded?.22*Math.max(.35,1-height/40):0));
      shadow.setAttribute("rx",String(36*Math.max(.5,1-height/55)));
      const dotY=dotMotion.step([values[POSE.lift]*.18],elapsed/1000,100,17)[0];
      dot.setAttribute("cx",String(120+(isReduced?0:dotLag[0])));
      dot.setAttribute("cy",String(20+(isReduced?0:Math.sin(t*1.9)*1.5+dotY+dotLag[1])));
      dot.setAttribute("r",String(7*(config?.dot==="sleep"?.7:values[POSE.dot])*(1+impulse*.1+(config?.dot==="pulse"&&!isReduced?Math.sin(t*3)*.06:0))));
      dot.setAttribute("opacity",String(asleep?0:config?.dot==="sleep"?.25:values[POSE.dim]));
      sleepSymbols.forEach((symbol,i)=>{
        const phase=((clock/2100+i/3)%1);
        symbol.setAttribute("opacity",String(!asleep?0:isReduced?(i===0?.7:0):Math.sin(phase*Math.PI)*.75));
        symbol.setAttribute("transform",`translate(${isReduced?0:phase*7} ${isReduced?0:-phase*20})`);
      });
      dot.style.fill=`color-mix(in srgb, var(--bit-dot), var(--bit-error) ${Math.max(0,Math.min(100,(config?.dot==="error"?1:values[POSE.error])*100))}%)`;
      if(isReduced){timer=window.setTimeout(wakeLoop,250);}else wakeLoop();
    }
    const visibility=()=>{clearTimeout(timer);if(document.hidden)stop();else {measure();wakeLoop();}};
    const scroll=()=>{controller.interact(clock);if(inView)measure();};
    const focus=()=>{leave();measure();};
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("pointermove",move,{passive:true});
    document.addEventListener("pointerout",leave);
    document.addEventListener("pointerdown",interact,{passive:true});
    document.addEventListener("keydown",interact);
    window.addEventListener("scroll",scroll,{passive:true});window.addEventListener("resize",measure);window.addEventListener("blur",focus);
    motion.addEventListener("change",visibility);
    let presses=0;
    let recentPresses:number[]=[];
    const click=()=>{
      // A short burst is playful overload; ordinary spaced presses keep the cycle.
      if(controller.reaction?.expression==="error" && clock<controller.reaction.until)return;
      recentPresses=recentPresses.filter(at=>clock-at<1600);
      recentPresses.push(clock);
      if(recentPresses.length>=5){
        recentPresses=[];perchSleeping=false;wakePending=false;wakeStarted=-Infinity;
        controller.interact(clock);react("error",1200,true,"visitor");return;
      }
      const wasSleeping=perchSleeping||lastState==="sleeping"||controller.reaction?.expression==="waking";
      perchSleeping=false;
      controller.interact(clock);
      if(wasSleeping){wakeStarted=clock;wakePending=true;react("surprised",650,true,"visitor");}
      else {
        wakePending=false;wakeStarted=-Infinity;
        const reactions:Expression[]=["happy","wink","surprised","proud","excited","thinking"];
        react(reactions[presses++%reactions.length],900,true,"visitor");
      }
    };
    const hover=(event:PointerEvent)=>{if(event.pointerType==="mouse" && controller.activity==="idle" && !controller.reaction)react("curious",500);};
    const button=root.closest("button");button?.addEventListener("click",click);button?.addEventListener("pointerenter",hover);
    wakeLoop();
    return ()=>{stop();clearTimeout(timer);observer.disconnect();resize.disconnect();unsubscribe?.();if(handleRef)handleRef.current=null;
      button?.removeEventListener("click",click);button?.removeEventListener("pointerenter",hover);document.removeEventListener("visibilitychange",visibility);document.removeEventListener("pointermove",move);document.removeEventListener("pointerout",leave);document.removeEventListener("pointerdown",interact);document.removeEventListener("keydown",interact);window.removeEventListener("scroll",scroll);window.removeEventListener("resize",measure);window.removeEventListener("blur",focus);motion.removeEventListener("change",visibility);};
  },[handleRef,pulse,locomotionRef,initialSleep]);
  const p=poseFor("idle");
  const visual=<svg ref={svg} viewBox="0 0 140 140" fill="none" className="bit-vector" aria-hidden="true" data-expression="idle">
    <ellipse data-perch-shadow cx="70" cy="126" rx="36" ry="4" opacity="0" className="bit-perch-shadow"/>
    <g data-body><rect x="20" y="20" width="100" height="100" rx="22" className="bit-body" />
      <g data-face className="bit-face">{[p.left,p.right].map((eye,i)=><g key={i}><path data-eye d={path(eye.points)} strokeWidth={eye.width}/><path data-extra d={path(eye.extra)} opacity="0" strokeWidth="6"/></g>)}</g>
    </g>{[0].map(i=><text key={i} data-sleep-symbol x="76" y="26" opacity="0" className="bit-sleep-symbol">Zzz...</text>)}<circle data-dot cx="120" cy="20" r="7" className="bit-dot"/>
  </svg>;
  return decorative?<span className="bit-art" aria-hidden="true">{visual}</span>:<button type="button" className="bit-button" aria-label="Say hello to BIT, the digital companion" title="Press to change BIT’s expression">{visual}</button>;
}
