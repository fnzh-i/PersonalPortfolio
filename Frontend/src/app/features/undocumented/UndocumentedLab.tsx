import { useEffect, useState } from 'react';
import type { BitHandle } from '../../components/mascot/BitMascot';
import { emit, subscribe } from './events';
import { dialogueRegistry, type Rarity } from './dialogue';
import { achievements, achievementStore } from './achievements';
import { publicCommands, secretCommands, executeCommand } from './commands';
import { notFoundHeadline } from './notFoundContent';
export default function UndocumentedLab({handleRef}:{handleRef:React.RefObject<BitHandle|null>}){
  const [rarity,setRarity]=useState<Rarity>('common');const [output,setOutput]=useState('');
  useEffect(()=>subscribe(event=>{
    if(event.type==='dialogue'){const line=dialogueRegistry.find(d=>d.trigger===event.trigger&&d.rarity===(event.rarity??'common'));if(line){handleRef.current?.context(line.expression,line.durationMs);setOutput(line.text);}}
    if(event.type==='reaction')handleRef.current?.context(event.expression,1600);
  }),[handleRef]);
  return <section className="undocumented-lab"><h2>Undocumented Features / development only</h2><p>Simulations affect this browser’s local discoveries. Connectivity and availability data remain untouched. Use the homepage to inspect companion placement.</p>
    <label>Dialogue rarity<select value={rarity} onChange={e=>setRarity(e.target.value as Rarity)}>{['common','uncommon','rare','legendary'].map(r=><option key={r}>{r}</option>)}</select></label>
    <div className="secret-actions">{[...new Set(dialogueRegistry.map(d=>d.trigger))].map(trigger=><button type="button" key={trigger} aria-label={`Simulate ${trigger} dialogue`} onClick={()=>{emit({type:'dialogue',trigger,force:true,rarity});setOutput(dialogueRegistry.find(d=>d.trigger===trigger&&d.rarity===rarity)?.text??'No line in this rarity.');}}>{trigger}</button>)}</div>
    <div className="secret-actions">{achievements.map(a=><button key={a.id} type="button" onClick={()=>achievementStore.unlock(a.id)}>{a.title}</button>)}<button type="button" onClick={()=>achievementStore.reset()}>Reset test progress</button></div>
    <label>Command registry<select defaultValue="" onChange={e=>setOutput(executeCommand(e.target.value).text)}><option value="" disabled>Select a command</option>{[...Object.keys(publicCommands),...Object.keys(secretCommands)].map(c=><option key={c}>{c}</option>)}</select></label>
    <div className="secret-actions"><button type="button" onClick={()=>emit({type:'terminal',source:'bit'})}>Open shell</button><button type="button" onClick={()=>{emit({type:'secret',id:'konami'});emit({type:'dialogue',trigger:'konami',force:true});}}>Konami simulation</button><button type="button" onClick={()=>emit({type:'collaboration'})}>Collaboration simulation</button><button type="button" onClick={()=>setOutput([0,.6,.8,.95].map(notFoundHeadline).join('\n'))}>404 variations</button><button type="button" onClick={()=>{emit({type:'dialogue',trigger:'offline',force:true});emit({type:'dialogue',trigger:'theme'});}}>Simultaneous events</button></div>
    <pre>{output}</pre><a href="/?bit-spatial">Homepage collision and reduced-motion checks ↗</a>
  </section>;
}
