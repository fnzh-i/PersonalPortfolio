import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {Link} from 'react-router';
import {achievementStore} from './achievements';
import type {GuideContext} from './bitGuideRegistry';

/** Explicit, small accessible guide surface; never opens automatically. */
export default function BitGuideMenu({getContext,routeKey}:{getContext:()=>GuideContext|null;routeKey:string}){
  const [context,setContext]=useState<GuideContext|null>(null),[detail,setDetail]=useState(false);
  const [openedKey,setOpenedKey]=useState('');
  const button=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDialogElement>(null);
  const state=useSyncExternalStore(achievementStore.subscribe,achievementStore.snapshot);
  const open=!!context&&openedKey===routeKey;
  useEffect(()=>{
    if(!open||!dialog.current)return;
    const node=dialog.current,previous=button.current,origin=location.href;
    node.showModal();
    const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    document.documentElement.dataset.undocumentedOpen='true';
    document.dispatchEvent(new Event('bit:spatial-refresh'));
    return()=>{
      node.close();document.body.style.overflow=overflow;delete document.documentElement.dataset.undocumentedOpen;
      document.dispatchEvent(new Event('bit:spatial-refresh'));
      // Spatial safety deliberately hides the dock under a modal. Wait for its
      // next valid/resting placement before returning keyboard focus.
      const deadline=performance.now()+1200;
      const restore=()=>{
        if(location.href!==origin||!previous?.isConnected||document.querySelector('dialog[open]'))return;
        if(document.activeElement!==document.body&&document.activeElement!==document.documentElement&&document.activeElement!==previous&&document.activeElement!==node&&!node.contains(document.activeElement))return;
        if(previous.checkVisibility({visibilityProperty:true})&&previous.closest('.bit-companion')?.getAttribute('data-travel')==='resting'){previous.focus({preventScroll:true});return;}
        if(performance.now()<deadline){window.setTimeout(restore,50);return;}
        document.getElementById('main-content')?.focus({preventScroll:true});
      };
      window.setTimeout(restore,0);
    };
  },[open]);
  const launch=()=>{
    if(document.querySelector('dialog[open]'))return;
    const ctx=getContext();if(!ctx)return;
    setDetail(false);setOpenedKey(routeKey);setContext(ctx);
  };
  const close=()=>setContext(null);
  return <><button ref={button} type="button" className="bit-guide-trigger" aria-label="Ask BIT about this section" aria-haspopup="dialog" aria-expanded={open} title="Ask BIT" onClick={launch}>?</button>
    {open&&context&&createPortal(<dialog ref={dialog} className="undocumented-dialog bit-guide-surface" aria-labelledby="bit-guide-title" onCancel={e=>{e.preventDefault();close();}}>
      <header><h2 id="bit-guide-title">BIT / Your portfolio guide</h2><button type="button" onClick={close} aria-label="Close BIT guide">Close ×</button></header>
      <div className="bit-guide-content">
        <p className="eyebrow">Context / {context.id.replace(/[:_-]/g,' ')}</p>
        <div className="bit-guide-answer" role="status" aria-live="polite">
          {state.preferences.dialogue?(detail?context.detail:context.overview):"BIT is muted. Turn dialogue back on to ask a question."}
        </div>
        <div className="bit-guide-actions">
          <button type="button" aria-pressed={!detail} onClick={()=>setDetail(false)} disabled={!state.preferences.dialogue}>What's this section?</button>
          <button type="button" aria-pressed={detail} onClick={()=>setDetail(true)} disabled={!state.preferences.dialogue}>Tell me more</button>
          {context.href&&context.href!==location.pathname&&<Link className="text-link" to={context.href} onClick={close}>Explore related page ↗</Link>}
        </div>
        <fieldset className="secret-preferences">
          <legend>BIT preferences</legend>
          <label><input type="checkbox" checked={state.preferences.guide} onChange={e=>achievementStore.preference('guide',e.target.checked)}/> Automatic section guide</label>
          <label><input type="checkbox" checked={state.preferences.dialogue} onChange={e=>achievementStore.preference('dialogue',e.target.checked)}/> BIT dialogue</label>
          <label><input type="checkbox" checked={state.preferences.animations} onChange={e=>achievementStore.preference('animations',e.target.checked)}/> BIT animations</label>
        </fieldset>
      </div>
    </dialog>,document.body)}
  </>;
}
