import {useEffect,useRef,type RefObject} from 'react';
import {bitBehaviorConfig,EpisodeGate,ScrollIntent,type ScrollState} from './bitBehavior';
import type {BitHandle} from './BitMascot';
import {emit,isEditing} from '../../features/undocumented/events';

const safeInput=()=>!document.hidden&&!isEditing(document.activeElement)&&!document.querySelector('dialog[open],[role="dialog"],[role="menu"],[data-dragging="true"]');
/** Scroll provenance and reaction episodes; navigation remains owned by the motion controller. */
export default function useBitAdaptive(handle:RefObject<BitHandle|null>,dock:RefObject<HTMLDivElement|null>,routeKey:string,disabled:boolean){
  const warning=useRef(new EpisodeGate()),hesitation=useRef(new EpisodeGate());
  useEffect(()=>{
    if(disabled)return;
    const sensor=new ScrollIntent();
    let timer=0,clear=0,lastIntent=-Infinity,suppressedUntil=performance.now()+350,fast=false,episodeHadFast=false,eligibleWarning=false,uncertain=false;
    const publish=(state:ScrollState)=>{
      if(dock.current){dock.current.dataset.scrollState=state.fast?'fast':state.settled?'settled':'moving';dock.current.dataset.scrollDirection=String(state.direction);}
      document.dispatchEvent(new CustomEvent<ScrollState>('bit:scroll-state',{detail:state}));
    };
    const reset=()=>{
      clearTimeout(timer);clearTimeout(clear);fast=false;episodeHadFast=false;eligibleWarning=false;uncertain=false;warning.current.end();hesitation.current.end();
      handle.current?.adaptive(null);publish(sensor.reset(scrollY,performance.now()));
    };
    const userIntent=(event:Event)=>{
      if(!event.isTrusted||!safeInput())return;
      if(event.target instanceof Element&&event.target.closest('.scroll-rail,.bit-motion-viewport'))return;
      const now=performance.now();
      if(now-lastIntent>bitBehaviorConfig.wheelWindowMs) sensor.reset(scrollY,now);
      lastIntent=now;suppressedUntil=0;
    };
    const commanded=(event:Event)=>{
      const target=event.target;
      if(event.type==='keydown'&&!['Home','End','PageUp','PageDown'].includes((event as KeyboardEvent).key))return;
      if(event.type==='click'&&(!(target instanceof Element)||!target.closest('a[href],.scroll-rail button')))return;
      suppressedUntil=performance.now()+1000;lastIntent=-Infinity;reset();
    };
    const settled=()=>{
      timer=0;lastIntent=-Infinity;publish(sensor.settle(scrollY,performance.now()));
      const wasFast=episodeHadFast,wasMovingFast=fast;fast=false;episodeHadFast=false;warning.current.end();
      if(wasFast){
        if(wasMovingFast){handle.current?.adaptive('dizzy',300);clear=window.setTimeout(()=>handle.current?.adaptive(null),350);}
        if(eligibleWarning&&safeInput())emit({type:'speech',kind:'adaptive',id:'fast-scroll',text:'Hey! Slow down!',expression:'dizzy',expiresAt:performance.now()+3500});
      }
      eligibleWarning=false;
    };
    const scroll=()=>{
      if(document.hidden)return;
      const now=performance.now(),genuine=now>=suppressedUntil&&now-lastIntent<=bitBehaviorConfig.wheelWindowMs&&safeInput();
      const state=sensor.sample(scrollY,now,window.visualViewport?.height??innerHeight,genuine);
      if(state.fast){
        if(!episodeHadFast){episodeHadFast=true;eligibleWarning=warning.current.begin(now,bitBehaviorConfig.warningCooldownMs);clearTimeout(clear);}
        handle.current?.adaptive('dizzy',650);
      }else if(fast){handle.current?.adaptive(null);}
      fast=state.fast;publish(state);clearTimeout(timer);timer=window.setTimeout(settled,bitBehaviorConfig.settleMs);
    };
    const boundary=(event:Event)=>{
      const active=!!(event as CustomEvent<{active:boolean}>).detail?.active;
      if(active===uncertain)return;uncertain=active;
      if(!active){hesitation.current.end();return;}
      if(fast||!safeInput())return;
      handle.current?.adaptive('hesitant',500);
      if(hesitation.current.begin(performance.now(),bitBehaviorConfig.hesitationCooldownMs))emit({type:'speech',kind:'adaptive',id:'anchor-hesitation',text:'Wait… where are we going?',expression:'hesitant',expiresAt:performance.now()+2200});
    };
    const visibility=()=>{lastIntent=-Infinity;suppressedUntil=performance.now()+350;reset();};
    reset();
    window.addEventListener('wheel',userIntent,{passive:true});window.addEventListener('touchmove',userIntent,{passive:true});window.addEventListener('scroll',scroll,{passive:true});
    document.addEventListener('click',commanded,true);document.addEventListener('keydown',commanded,true);document.addEventListener('bit:anchor-uncertain',boundary);
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pageshow',visibility);window.addEventListener('resize',visibility);window.visualViewport?.addEventListener('resize',visibility);
    return()=>{reset();window.removeEventListener('wheel',userIntent);window.removeEventListener('touchmove',userIntent);window.removeEventListener('scroll',scroll);document.removeEventListener('click',commanded,true);document.removeEventListener('keydown',commanded,true);document.removeEventListener('bit:anchor-uncertain',boundary);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pageshow',visibility);window.removeEventListener('resize',visibility);window.visualViewport?.removeEventListener('resize',visibility);};
  },[handle,dock,routeKey,disabled]);
}
