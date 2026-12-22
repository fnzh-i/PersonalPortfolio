import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useInterfaceSound } from "../../context/sound";
import { getLanyardClient } from "../../services/lanyardClient";
import { PRESENCE_CONFIG } from "../../config/presence";
import { musicSession } from "../../services/musicRhythm";
import { presenceActivity, type Expression } from "./bitEngine";
import { neutralLocomotion } from "./bitJump";
import useBitMovement from "./useBitMovement";
import BitSpatialDebugOverlay from "./spatial/BitSpatialDebugOverlay";
import BitMascot, { type BitHandle } from "./BitMascot";

import BitDialogueBubble from "../../features/undocumented/BitDialogueBubble";
import BitDiscoveries from "../../features/undocumented/BitDiscoveries";
import BitGuideMenu from "../../features/undocumented/BitGuideMenu";
import useBitGuide from "../../features/undocumented/useBitGuide";
import useBitAdaptive from "./useBitAdaptive";

export default function BitCompanion() {
  const {pathname,key,hash}=useLocation();
  const routeKey=pathname+hash+key;
  const lab=pathname==="/__bit"||pathname==="/__fluid";
  const handleRef=useRef<BitHandle|null>(null);
  const dock=useRef<HTMLDivElement>(null);
  const locomotionRef=useRef(neutralLocomotion());
  const {rail}=useInterfaceSound();
  const [notFound,setNotFound]=useState(false);
  const client=getLanyardClient(PRESENCE_CONFIG.enabled?PRESENCE_CONFIG.userId:"");
  useEffect(()=>client.subscribe(()=>{}),[client]);
  const activity=useCallback(()=>musicSession(client.getSnapshot(),Date.now())?"jamming":presenceActivity(client.getSnapshot(),Date.now()),[client]);
  const pulse=useCallback((listener:()=>void)=>rail?.onWake(listener)??(()=>{}),[rail]);
  useBitMovement(dock,pathname,lab,false,locomotionRef,handleRef);
  useBitAdaptive(handleRef,dock,routeKey,lab);
  const getGuideContext=useBitGuide(pathname,routeKey,dock,lab);
  useEffect(()=>{
    const check=()=>setNotFound(!!document.querySelector('[data-bit-anchor="404"]'));
    const observer=new MutationObserver(check);observer.observe(document.getElementById("main-content")!,{childList:true,subtree:true});check();
    return()=>observer.disconnect();
  },[pathname]);
  useEffect(()=>{
    const project=(event:Event)=>{
      const id=(event as CustomEvent<{id:string;direction:number}>).detail.id;
      const reaction:Expression=id==="notako"?"happy":id==="notchako"?"wink":id==="notedbro"?"thinking":"curious";
      handleRef.current?.react(reaction,800);
      handleRef.current?.look((event as CustomEvent<{direction:number}>).detail.direction);
    };
    document.addEventListener("bit:project",project);
    return ()=>document.removeEventListener("bit:project",project);
  },[]);
  if(lab)return null;
  return <div className="bit-motion-viewport"><aside ref={dock} className="bit-companion" aria-label="BIT digital companion">
    <BitMascot initialSleep locomotionRef={locomotionRef} handleRef={handleRef} activity={activity} pulse={pulse} settings={{expression:notFound?"confused":undefined}}/>
    <BitDiscoveries/>
    <BitGuideMenu key={routeKey} getContext={getGuideContext} routeKey={routeKey}/>
  </aside><BitDialogueBubble handleRef={handleRef} dock={dock} routeKey={routeKey}/>{import.meta.env.DEV&&<BitSpatialDebugOverlay/>}</div>;
}
