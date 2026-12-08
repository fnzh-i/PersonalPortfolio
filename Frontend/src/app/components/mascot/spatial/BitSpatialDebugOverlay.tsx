import { useEffect, useState } from 'react';
import type { Box, Curve } from '../bitMovement';
import type { Candidate, Grid, NavigationMode } from './geometry';
import type { SpatialMap } from './scanner';
export type SpatialDebugFrame={map:SpatialMap;region:Box;grid:Omit<Grid,'cells'>&{cells:number[]};candidates:Candidate[];selected:Candidate|null;envelope:Box;route:Curve[];rejected:Curve[];mode:NavigationMode;anchor:Box|null;reason:string;duration:number};
export default function BitSpatialDebugOverlay(){
  const [data,setData]=useState<SpatialDebugFrame|null>(null),[grid,setGrid]=useState(false),[shown,setShown]=useState(true);
  useEffect(()=>{const listener=(e:Event)=>setData((e as CustomEvent<SpatialDebugFrame>).detail);document.addEventListener('bit:spatial-debug',listener);document.dispatchEvent(new Event('bit:spatial-refresh'));return()=>document.removeEventListener('bit:spatial-debug',listener);},[]);
  if(!import.meta.env.DEV||!new URLSearchParams(location.search).has('bit-spatial'))return null;
  const rect=(b:Box,color:string,key:string|number)=><rect key={key} x={b.x} y={b.y} width={b.width} height={b.height} fill={color} fillOpacity=".06" stroke={color} strokeWidth="1"/>;
  const curve=(c:Curve,color:string,key:number)=><path key={key} d={`M${c.from.x} ${c.from.y} C${c.c1.x} ${c.c1.y} ${c.c2.x} ${c.c2.y} ${c.to.x} ${c.to.y}`} fill="none" stroke={color} strokeWidth="2"/>;
  return <div className="bit-spatial-debug" data-bit-ignore="true">
    {shown&&data&&<svg aria-hidden="true" style={{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:40}}>
      {rect(data.map.viewport,'#888','viewport')}{rect(data.region,'#a855f7','region')}
      {data.map.hard.map((b,i)=>rect(b,'#dc2626',`h${i}`))}{data.map.soft.map((b,i)=>rect(b,'#999',`s${i}`))}{data.map.restricted.map((b,i)=>rect(b,'#ea580c',`r${i}`))}
      {data.grid.spaces.slice(0,12).map((b,i)=>rect(b,'#16a34a',`a${i}`))}
      {grid&&data.grid.cells.map((occupied,i)=>rect({x:data.grid.region.x+i%data.grid.cols*data.grid.cell,y:data.grid.region.y+Math.floor(i/data.grid.cols)*data.grid.cell,width:data.grid.cell,height:data.grid.cell},occupied===2?'#ea580c':occupied===3?'#eab308':occupied?'#dc2626':'#16a34a',`g${i}`))}
      {data.anchor&&rect(data.anchor,data.mode==='locked'?'#a855f7':'#eab308','anchor')}
      {data.candidates.slice(0,20).map((c,i)=><g key={i}>{rect({...c.point,width:c.size,height:c.size},'#16a34a',i)}<text x={c.point.x} y={c.point.y} fontSize="10" fill="#16a34a">{c.score.toFixed(2)}</text></g>)}
      {rect(data.envelope,'#2345e8','envelope')}{data.selected&&rect({...data.selected.point,width:data.selected.size,height:data.selected.size},'#2345e8','selected')}
      {data.rejected.map((c,i)=>curve(c,'#dc2626',i))}{data.route.map((c,i)=>curve(c,'#2345e8',i))}
    </svg>}
    <div style={{position:'fixed',bottom:12,left:12,zIndex:41,background:'var(--background)',color:'var(--text)',border:'1px solid #2345e8',padding:12,font:'11px monospace',maxWidth:300}}>
      <strong>Spatial Navigation Debug</strong><p>{data?.mode} · {data?.reason} · {data?.duration.toFixed(2)} ms · size {data?.selected?.size??'hidden'}</p>
      <label><input type="checkbox" checked={shown} onChange={e=>setShown(e.target.checked)}/> Overlay</label>{' '}<label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Grid</label>
      <label> Approved size <select aria-label="Spatial character size" onChange={e=>document.dispatchEvent(new CustomEvent('bit:spatial-size',{detail:e.target.value}))}>{[0,80,68,60,56,48].map(n=><option key={n} value={n}>{n||'Auto'}</option>)}</select></label>
      <label> Candidate <select aria-label="Spatial candidate" value="" onChange={e=>document.dispatchEvent(new CustomEvent('bit:spatial-select',{detail:e.target.value}))}><option value="" disabled>Choose safe destination</option>{data?.candidates.slice(0,20).map((c,i)=><option key={i} value={i}>{i+1} · score {c.score.toFixed(2)}</option>)}</select></label>
      <p>Resize or rotate the browser to test the actual viewport.</p>
      <button type="button" onClick={()=>document.dispatchEvent(new Event('bit:spatial-refresh'))}>Invalidate layout / interrupt</button>{' '}
      <select aria-label="Spatial destination" defaultValue="" onChange={e=>document.getElementById(e.target.value)?.scrollIntoView({block:'center',behavior:'instant'})}><option value="" disabled>Choose section</option>{['selected-work','capabilities','github-activity','experience','contact'].map(id=><option key={id}>{id}</option>)}</select>
    </div>
  </div>;
}
