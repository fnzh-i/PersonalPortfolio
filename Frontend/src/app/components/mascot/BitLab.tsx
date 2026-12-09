import { dancePatterns, type JamSettings } from "./bitJam";
import UndocumentedLab from "../../features/undocumented/UndocumentedLab";
import { useRef, useState } from "react";
import { expressions, type Activity, type Expression } from "./bitEngine";
import BitMascot, { type BitHandle, type BitSettings } from "./BitMascot";
import BitJumpLab from "./BitJumpLab";
import { useTheme } from "../../context/theme";

export default function BitLab(){
  const handleRef=useRef<BitHandle|null>(null);
  const [settings,setSettings]=useState<BitSettings>({activity:"idle",speed:1,stiffness:190,damping:26});
  const {setPreference}=useTheme();
  const patch=(value:Partial<BitSettings>)=>setSettings(current=>({...current,...value}));
  const jam=(value:Partial<JamSettings>)=>patch({expression:undefined,jam:{playing:false,...settings.jam,...value}});
  return <div className="container bit-lab">
    <p className="eyebrow">FN.SH / CHARACTER IDENTITY 001 / DEVELOPMENT ONLY</p>
    <h1>Meet bit<span className="accent">.</span></h1><p>Small in form. Curious by design.</p>
    <div className="bit-lab-grid"><div className="bit-stage"><BitMascot settings={settings} handleRef={handleRef}/><span className="eyebrow">ORIGINAL / V1.0 · 140 × 140</span></div>
    <div className="bit-lab-settings">
      <fieldset><legend>BIT — Jam Mode</legend>
      <button type="button" onClick={()=>{handleRef.current?.wake();jam({playing:true});}}>Start simulated music</button>
      <button type="button" onClick={()=>jam({playing:false})}>Stop simulated music</button>
      <button type="button" onClick={()=>jam({track:(settings.jam?.track??0)+1})}>Next simulated track</button>
      <label>Simulated BPM<input type="range" min="60" max="180" value={settings.jam?.bpm??108} onChange={e=>jam({bpm:Number(e.target.value)})}/><output>{settings.jam?.bpm??'108 procedural'}</output></label>
      <button type="button" onClick={()=>jam({bpm:undefined})}>Missing BPM</button>
      <label>Dance pattern<select value={settings.jam?.pattern??'automatic'} onChange={e=>jam({pattern:e.target.value==='automatic'?undefined:e.target.value as JamSettings['pattern']})}>{['automatic',...dancePatterns].map(x=><option key={x}>{x}</option>)}</select></label>
      {([['intensity',0,1,.1,.8],['amplitude',0,1,.1,1],['particles',0,5,1,5],['lifetime',1600,2600,100,2100],['speed',.5,1.5,.1,1]] as const).map(([key,min,max,step,fallback])=><label key={key}>{key}<input type="range" min={min} max={max} step={step} value={settings.jam?.[key]??fallback} onChange={e=>jam({[key]:Number(e.target.value)})}/></label>)}
      <label>Presence simulation<select value={settings.jam?.failure??'none'} onChange={e=>jam({failure:e.target.value as JamSettings['failure']})}>{['none','stale','disconnected'].map(x=><option key={x}>{x}</option>)}</select></label>
      <p>Inspect SVG data-jamming, data-dance, and the original dot. Simulations use a separate clock and never alter production presence.</p></fieldset>
      <label>Persistent activity<select value={settings.activity} onChange={e=>patch({expression:undefined,activity:e.target.value as Activity})}>{["idle","coding","listening","focused","sleepy","sleeping","jamming"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Temporary reaction<select defaultValue="happy" onChange={e=>{patch({expression:undefined});handleRef.current?.react(e.target.value as Expression,1400,true);}}>{expressions.map(x=><option key={x}>{x}</option>)}</select></label>
      {([['speed','Animation speed',.25,2,.25],['stiffness','Spring stiffness',70,300,10],['damping','Damping',12,40,1]] as const).map(([key,label,min,max,step])=><label key={key}>{label} <output>{settings[key]}</output><input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e=>patch({[key]:Number(e.target.value)})}/></label>)}
      <label>Appearance<select aria-label="Lab appearance" defaultValue="system" onChange={e=>setPreference(e.target.value as "light"|"dark"|"system")}><option>system</option><option>light</option><option>dark</option></select></label>
      <label><input type="checkbox" checked={settings.reduced??false} onChange={e=>patch({reduced:e.target.checked})}/> Simulate reduced motion</label>
      <label>Status dot<select value={settings.dot??"normal"} onChange={e=>patch({dot:e.target.value as BitSettings['dot']})}>{["normal","pulse","sleep","error"].map(x=><option key={x}>{x}</option>)}</select></label>
    </div></div>
    <div className="bit-expression-grid" aria-label="Expression controls">{expressions.map(expression=><button type="button" key={expression} aria-pressed={settings.expression===expression} onClick={()=>patch({expression})}>{expression}</button>)}</div>
    <div className="bit-lab-actions"><button type="button" onClick={()=>patch({expression:undefined,gaze:undefined})}>Automatic behavior</button><button type="button" onClick={()=>{patch({expression:undefined});handleRef.current?.sleep();}}>Sleep now</button><button type="button" onClick={()=>{patch({expression:undefined,activity:"idle"});handleRef.current?.wake();}}>Wake up</button><button type="button" onClick={()=>{patch({expression:undefined});handleRef.current?.react("excited",900,true);}}>Interrupt with excitement</button></div>
    <fieldset className="bit-gaze"><legend>Gaze direction</legend>{[["↖",-5,-4],["↑",0,-4],["↗",5,-4],["←",-5,0],["·",0,0],["→",5,0],["↙",-5,4],["↓",0,4],["↘",5,4]].map(([label,x,y])=><button type="button" key={String(label)} aria-label={`Gaze ${label}`} onClick={()=>patch({gaze:{x:Number(x),y:Number(y)}})}>{label}</button>)}</fieldset>
    <BitJumpLab jam={settings.jam}/>
    <UndocumentedLab handleRef={handleRef}/>
    <section><h2>Spatial Navigation Debug</h2><p>Inspect the real homepage geometry, candidates, grid, collision envelopes and accepted or rejected trajectories.</p><a href="/?bit-spatial">Open live spatial navigation debug</a></section>
    <p>Move the pointer nearby, tap BIT, or interrupt a reaction. Listening sway is procedural, using the rail’s ambient clock; it does not claim beat synchronization.</p>
  </div>;
}
