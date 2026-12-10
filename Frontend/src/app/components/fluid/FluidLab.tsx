import { useState } from 'react';
import FluidText from './FluidText';
import FluidNumber, { FluidPercentage } from './FluidNumber';
import FluidTextTransition from './FluidTextTransition';
export default function FluidLab(){
  const [replay,setReplay]=useState(0),[duration,setDuration]=useState(1000),[stagger,setStagger]=useState(75),[fade,setFade]=useState(.18),[reduced,setReduced]=useState(false),[value,setValue]=useState(1195),[replacement,setReplacement]=useState('Built. Shipped. In use.');
  return <div className="container" style={{paddingBlock:80}}>
    <header className="page-heading"><p className="eyebrow">Development / Fluid Typography</p><h1>Same identity. Better motion.</h1></header>
    <fieldset style={{display:'flex',flexWrap:'wrap',gap:24,padding:24,marginBottom:40}}>
      <legend>Motion controls</legend>
      <label>Duration <input aria-label="Duration" type="range" min="100" max="2400" step="100" value={duration} onChange={e=>setDuration(+e.target.value)}/>{duration}ms</label>
      <label>Stagger <input aria-label="Stagger" type="range" min="0" max="120" value={stagger} onChange={e=>setStagger(+e.target.value)}/>{stagger}ms</label>
      <label>Gradient fade <input aria-label="Gradient fade" type="range" min="0" max=".4" step=".01" value={fade} onChange={e=>setFade(+e.target.value)}/></label>
      <label><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/>Simulate reduced motion</label>
      <button className="button" onClick={()=>setReplay(n=>n+1)}>Replay</button>
      <label>Number <input aria-label="Number" type="number" step=".01" value={value} onChange={e=>setValue(+e.target.value)}/></label>
      <button className="button" onClick={()=>setReplacement(s=>s==='Built. Shipped. In use.'?'From pixels to protocols.':'Built. Shipped. In use.')}>Replace text</button>
    </fieldset>
    <div key={replay} className="section" style={{display:'grid',gap:32}}>
      {(['character','word','line','block'] as const).map(mode=><div key={mode}><p className="eyebrow">{mode}</p><FluidText as="h2" mode={mode} trigger="mount" durationMs={duration} staggerMs={stagger} fadeTop={fade} fadeBottom={fade} disabled={reduced}>{mode==='character'?'Fluid typography.':mode==='word'?'Built. Shipped. In use.':"Curiosity is the starting point. I build modern web applications, native iOS apps, and reliable backend systems."}</FluidText></div>)}
      <dl className="activity-stats"><div><dt>Integer</dt><dd><FluidNumber value={Math.trunc(value)} trigger="change" durationMs={duration} disabled={reduced}/></dd></div><div><dt>Decimal</dt><dd><FluidNumber value={value} decimals={2} trigger="change" durationMs={duration} disabled={reduced}/></dd></div><div><dt>Percentage</dt><dd><FluidPercentage value={value} trigger="change" durationMs={duration} disabled={reduced}/></dd></div></dl>
      <h2><FluidTextTransition durationMs={duration} disabled={reduced}>{replacement}</FluidTextTransition></h2>
      <p>Character splitting is opt-in. Production paragraphs use measured native lines. Resize or font changes settle active entrances immediately.</p>
    </div>
  </div>;
}
