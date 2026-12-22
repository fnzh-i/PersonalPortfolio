import { useEffect, useRef } from "react";
import { BitController, flatten, gazeFor, path, POSE, poseFor, Springs, type Activity, type Expression } from "./bitEngine";
import "./bit.css";
import { musicClock, MusicClock } from "../../services/musicRhythm";
import { dancePose, dancePatterns, type JamSettings } from "./bitJam";
import { achievementStore } from "../../features/undocumented/achievements";
import { emit } from "../../features/undocumented/events";
import { neutralLocomotion, type Locomotion } from "./bitJump";

export type BitSettings = { jam?:JamSettings; expression?:Expression; activity?:Activity; speed?:number; stiffness?:number; damping?:number; reduced?:boolean; gaze?:{x:number;y:number}; dot?:"normal"|"pulse"|"sleep"|"error" };
export type BitHandle = { react:(expression:Expression,duration?:number,force?:boolean)=>void; sleep:()=>void; wake:()=>void; look:(direction:number)=>void; context:(expression:Expression,duration?:number)=>void; adaptive:(expression:"dizzy"|"hesitant"|null,duration?:number)=>void };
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
    const notes=[...root.querySelectorAll<SVGGElement>("[data-jam-note]")];
    const jamPose=new Springs([0,0,0,1,1]);
    const labClock=new MusicClock();
    const particles=notes.map(()=>({born:-Infinity,x:0,y:0,side:1,life:2100}));
    let jamMix=0, lastEmission=-Infinity, lastDialogue=-Infinity, wasJamming=false, explicitSleep=false, jamStarted=0;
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
    const react=(expression:Expression,duration=900,force=false,source:"incidental"|"visitor"|"context"|"adaptive"="incidental")=>{controller.react(expression,clock,duration,force,source); wakeLoop();};
    const controls:BitHandle={react,adaptive:(expression,duration=650)=>{
      if(!expression){if(controller.reaction?.source==="adaptive")controller.reaction=null;wakeLoop();return;}
      if(explicitSleep)return;perchSleeping=false;react(expression,duration,false,"adaptive");
    },context:(expression,duration=1100)=>react(expression,duration,false,"context"),look:(direction)=>{contextDirection=Math.sign(direction);contextGazeUntil=clock+900;wakeLoop();},sleep:()=>{explicitSleep=true;controller.lastInteraction=clock-90001;controller.reaction=null;wakeLoop();},wake:()=>{explicitSleep=false;controller.interact(clock);wakeLoop();}};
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
    function stop(){particles.forEach(p=>p.born=-Infinity);notes.forEach(n=>n.setAttribute("opacity","0"));cancelAnimationFrame(frame);clearTimeout(timer);frame=0;previous=0;}
    function wakeLoop(){clearTimeout(timer);if(!frame && inView && !document.hidden) frame=requestAnimationFrame(animateBit);}
    function animateBit(time:number){
      frame=0;
      if(!inView || document.hidden){previous=0;return;}
      const elapsed=previous?Math.min(time-previous,64):16.67; previous=time;clock+=elapsed;
      const config=options.current.settings;
      const isReduced=reduced() || !achievementStore.state.preferences.animations;
      const requested=config?.activity ?? options.current.activity?.() ?? "idle";
      const jamming=!explicitSleep && (config?.jam ? config.jam.playing && (!config.jam.failure || config.jam.failure==="none") : requested==="jamming");
      const rhythm=(config?.jam?labClock:musicClock).read(Date.now(),config?.jam?.bpm);
      if(jamming && !wasJamming){jamStarted=clock;perchSleeping=false;lastEmission=-Infinity;}
      wasJamming=jamming;
      jamMix+=(Number(jamming)-jamMix)*(1-Math.exp(-elapsed/320));
      if(jamming && clock-lastDialogue>90000){lastDialogue=clock;emit({type:"dialogue",trigger:"music"});}
      const locomotion=isReduced?neutralLocomotion():locomotionRef?.current??neutralLocomotion();
      const moving=movementPose.step([locomotion.scaleX,locomotion.scaleY,locomotion.lift,locomotion.tilt],elapsed/1000,190,locomotion.damping);
      const dotLag=movementDot.step([locomotion.dotX,locomotion.dotY],elapsed/1000,100,17);
      const resolved=controller.resolve(clock,jamming?"jamming":requested==="jamming"?"idle":requested);
      const dance=dancePose(rhythm.beat,rhythm.bpm,config?.jam?.pattern);
      const placement=root.closest<HTMLElement>('.bit-companion')?.dataset.placement;
      if(perchSleeping && placement && placement!=="portrait")perchSleeping=false;
      const wakeAge=clock-wakeStarted;
      if(wakeAge>=650 && wakePending){wakePending=false;controller.react("excited",clock,1400,true,"visitor");}
      const state=explicitSleep?"sleeping":perchSleeping&&controller.reaction?.source!=="context"?"sleeping":controller.reaction ? controller.resolve(clock,jamming?"jamming":requested==="jamming"?"idle":requested) : config?.expression ?? (jamming?(isReduced?"listening":dance.expression):resolved);
      const asleep=state==="sleeping";
      if(state!==lastState){root.dataset.expression=state;lastState=state;stateSince=clock;}
      root.dataset.motion=isReduced?"reduced":"full";
      root.dataset.activity=controller.activity;
      root.dataset.jamming=String(jamming);
      root.dataset.dance=dancePatterns[dance.index];
      root.dataset.rhythm=rhythm.source;
      root.dataset.beat=String(rhythm.beat);
      const target=flatten(poseFor(state));
      const strength=isReduced?0:jamMix*(locomotion.active?0:controller.reaction?.source==="adaptive"?0:controller.reaction?.source==="visitor"?.3:1)*(config?.jam?.intensity??.8)*(config?.jam?.amplitude??1);
      const dancing=jamPose.step([dance.x*strength,dance.y*strength,dance.tilt*strength,1+(dance.sx-1)*strength,1+(dance.sy-1)*strength],elapsed/1000,190,26);
      const t=time/1000;
      if(!isReduced){
        if(clock>=nextBlink && !asleep){blinkAt=clock;doubleBlink=Math.random()<.1;nextBlink=clock+3000+Math.random()*4000;}
        if(clock>=nextGlance){glanceUntil=clock+900;nextGlance=clock+20000+Math.random()*25000;}
        if(clock>=nextPosture){postureUntil=clock+1500;nextPosture=clock+15000+Math.random()*15000;}
        target[POSE.scale]*=1+Math.sin(t*(asleep?1.3:1.7))*.006;
        target[POSE.tilt]+=state==="listening"&&!jamming?Math.sin(t*2.1)*3:clock<postureUntil?Math.sin((postureUntil-clock)/1500*Math.PI)*1.5:0;
        target[POSE.dot]+=Math.sin(t*2.1)*.025;
        if((state==="excited" || state==="happy") && controller.reaction){
          const age=clock-controller.reaction.started;
          if(age<80){target[POSE.lift]=3;target[POSE.scale]=.98;}
          else if(state==="excited")target[POSE.lift]-=Math.abs(Math.sin((age-80)/820*Math.PI*2))*2;
        }
        if(wakeAge<650){
          target[POSE.lift]+=wakeAge<90?3*Math.sin(wakeAge/90*Math.PI):-26*Math.sin((wakeAge-90)/560*Math.PI);
        }
        if(state==="dizzy"||state==="hesitant"){
          const age=clock-stateSince,span=state==="dizzy"?520:390;
          if(age<span)target[POSE.tilt]+=Math.sin(age/span*Math.PI*4)*3*(1-age/span);
          if(state==="dizzy")target[POSE.lift]+=Math.sin(Math.min(1,age/span)*Math.PI)*1.8;
        }
        if(state==="error") target[POSE.tilt]+=Math.sin((clock-stateSince)*.045)*1.8*Math.max(0,1-(clock-stateSince)/360);
      }
      const b=clock-blinkAt;
      const blink=isReduced || asleep?1: b<170?1-Math.sin(b/170*Math.PI)*.94:doubleBlink && b>210 && b<380?1-Math.sin((b-210)/170*Math.PI)*.94:1;
      const wanted=locomotion.active?{x:locomotion.gazeX,y:locomotion.gazeY,tilt:0}:config?.gaze?{...config.gaze,tilt:config.gaze.x*.6}:clock<contextGazeUntil?{x:contextDirection*5,y:0,tilt:contextDirection*3}:clock<glanceUntil && pointer.x===0?{x:2.5,y:-1,tilt:1}:pointer;
      const g=gaze.step(isReduced || asleep?[0,0,0]:[wanted.x,wanted.y,wanted.tilt],elapsed/1000,220,28);
      const values=isReduced?target:springs.step(target,elapsed/1000*(config?.speed??1),config?.stiffness??190,config?.damping??26);
      if(isReduced){springs.values=[...target];springs.velocity.fill(0);}
      body.setAttribute("transform",`translate(${isReduced?0:dancing[0]} ${isReduced?0:values[POSE.lift]+moving[2]+dancing[1]}) translate(70 70) rotate(${isReduced?0:Math.max(-12,Math.min(12,values[POSE.tilt]+g[2]+moving[3]+dancing[2]))}) scale(${isReduced?1:moving[0]*dancing[3]/Math.sqrt(values[POSE.scale])} ${isReduced?1:values[POSE.scale]*moving[1]*dancing[4]}) translate(-70 -70)`);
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
      const indicator=jamming?Math.max(0,1-(clock-jamStarted)/250):!isReduced && particles.some(p=>clock-p.born<p.life)?0:1;
      dot.style.transition=jamming?"fill .3s,transform .25s":"fill .3s,opacity .3s,transform .25s";
      dot.style.opacity=String(asleep?0:indicator);
      dot.style.transformOrigin="120px 20px";
      dot.style.transform=`scale(${.85+.15*indicator})`;
      dot.setAttribute("opacity",String(asleep?0:config?.dot==="sleep"?.25:values[POSE.dim]));
      // Five fixed SVG slots; no DOM creation or React frame updates.
      const max=Math.max(0,Math.min(5,config?.jam?.particles??5));
      if(jamming && !isReduced && jamMix>.75 && !locomotion.active && controller.reaction?.source!=="adaptive" && rhythm.beat-lastEmission>=2){
        const slot=particles.findIndex(p=>clock-p.born>=p.life);
        if(slot>=0 && slot<max){
          const side=rect.right>innerWidth-48?-1:1;
          particles[slot]={born:clock,x:70+side*35+dancing[0],y:16+values[POSE.lift]+dancing[1],side,life:config?.jam?.lifetime??2100};
          lastEmission=rhythm.beat;
        }
      }
      notes.forEach((note,i)=>{
        const particle=particles[i], age=clock-particle.born, phase=age/particle.life;
        const shown=!isReduced && age>=0 && phase<1;
        const opacity=shown?Math.min(1,age/200,(particle.life-age)/500)*.75:0;
        note.setAttribute("opacity",String(opacity));
        if(shown)note.setAttribute("transform",`translate(${particle.x+particle.side*phase*9} ${particle.y-phase*24*(config?.jam?.speed??1)}) rotate(${particle.side*(phase*18-8)}) scale(${.8+phase*.25})`);
      });
      sleepSymbols.forEach((symbol,i)=>{
        const phase=((clock/2100+i/3)%1);
        symbol.setAttribute("opacity",String(!asleep || jamming?0:isReduced?(i===0?.7:0):Math.sin(phase*Math.PI)*.75));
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
      explicitSleep=false;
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
    </g>{[0].map(i=><text key={i} data-sleep-symbol x="76" y="26" opacity="0" className="bit-sleep-symbol">Zzz...</text>)}{[0,1,2,3,4].map(i=><g key={`note-${i}`} data-jam-note opacity="0" className="bit-jam-note"><path data-note-stem d={i%3===1?"M0 0V-17M12 -3V-20":"M0 0V-17"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      {i%3===1?<path data-note-beam d="M0 -17L12 -20V-16.5L0 -13.5Z"/>:i%3===0?<path data-note-flag d="M0 -17C1.5 -13 7 -13 7 -9C7 -6.8 5.8 -5.2 4.5 -4C6.2 -7.5 4.5 -9.5 0 -11Z"/>:null}
      <ellipse cx="-3" cy="0" rx="3.6" ry="2.35" transform="rotate(-22 -3 0)"/>{i%3===1&&<ellipse cx="9" cy="-3" rx="3.6" ry="2.35" transform="rotate(-22 9 -3)"/>}</g>)}<circle data-dot cx="120" cy="20" r="7" className="bit-dot"/>
  </svg>;
  return decorative?<span className="bit-art" aria-hidden="true">{visual}</span>:<button type="button" className="bit-button" aria-label="Say hello to BIT, the digital companion" title="Press to change BIT’s expression">{visual}</button>;
}
