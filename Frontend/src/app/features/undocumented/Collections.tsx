import { useState, useSyncExternalStore } from 'react';
import FeatureDialog from './FeatureDialog';
import { achievements, achievementStore } from './achievements';
import { releaseNotes } from './releaseNotes';
import { TAGLINE } from './config';
import { emit } from './events';
export default function Collections({panel,onClose}:{panel:'achievements'|'changelog';onClose:()=>void}){
  const state=useSyncExternalStore(achievementStore.subscribe,achievementStore.snapshot);
  const [confirm,setConfirm]=useState(false);
  return <FeatureDialog title={panel==='achievements'?'Undocumented Achievements':'BIT Release Notes'} onClose={onClose}>
    <div className="secret-collection">
      <p className="undocumented-tagline">{TAGLINE}</p>
      {panel==='achievements'?<>
        <p className="eyebrow">{String(Object.keys(state.unlocked).length).padStart(2,'0')} / 08 DISCOVERED</p>
        <p className="secret-note">Saved in this browser when storage is available. Clearing browser data resets discoveries.</p>
        <ol className="achievement-list">{achievements.map(a=><li key={a.id}><span aria-hidden="true">{state.unlocked[a.id]?a.icon:'◇'}</span><div><h3>{a.hidden&&!state.unlocked[a.id]?'Undiscovered':a.title}</h3><p>{state.unlocked[a.id]?a.description:a.hidden?'Some features reward a closer look.':'Keep exploring.'}</p></div><span className="sr-only">{state.unlocked[a.id]?'Unlocked':'Locked'}</span></li>)}</ol>
        <fieldset className="secret-preferences"><legend>Local preferences</legend>{(['dialogue','notifications','animations','guide'] as const).map(key=><label key={key}><input type="checkbox" checked={state.preferences[key]} onChange={e=>achievementStore.preference(key,e.target.checked)}/>{key==='dialogue'?'BIT dialogue':key==='notifications'?'Achievement notifications':key==='guide'?'Automatic section guide':'Optional Easter egg animations'}</label>)}</fieldset>
        <div className="secret-actions"><button type="button" onClick={()=>emit({type:'panel',panel:'changelog'})}>BIT release notes ↗</button>{confirm?<><span>Reset discoveries and preferences?</span><button type="button" onClick={()=>{achievementStore.reset();setConfirm(false);}}>Confirm reset</button><button type="button" onClick={()=>setConfirm(false)}>Cancel</button></>:<button type="button" onClick={()=>setConfirm(true)}>Reset progress</button>}</div>
      </>:<><p className="secret-note">Fictional character changelog. These versions describe BIT’s story, not the FN.SH deployment.</p><ol className="release-list">{releaseNotes.map(r=><li key={r.version}><span className="eyebrow">{r.version}</span><h3>{r.title}</h3><ul>{r.notes.map(note=><li key={note}>{note}</li>)}</ul></li>)}</ol></>}
    </div>
  </FeatureDialog>;
}
