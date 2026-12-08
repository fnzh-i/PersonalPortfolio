import { useEffect, useRef, type ReactNode } from 'react';
export default function FeatureDialog({title,onClose,children,retro=false}:{title:string;onClose:()=>void;children:ReactNode;retro?:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.showModal();
    document.documentElement.dataset.undocumentedOpen='true';
    const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{dialog.close();delete document.documentElement.dataset.undocumentedOpen;document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  return <dialog ref={ref} className={`undocumented-dialog${retro?' terminal-retro':''}`} aria-labelledby="undocumented-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
    <header><h2 id="undocumented-title">{title}</h2><button type="button" onClick={onClose} aria-label="Close hidden interface">Close ×</button></header>{children}
  </dialog>;
}
