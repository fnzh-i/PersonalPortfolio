import type { Expression } from '../../components/mascot/bitEngine';
export type Trigger = 'music'|'click'|'hover'|'idle'|'scroll'|'upward'|'theme'|'footer'|'offline'|'online'|'project'|'notchako'|'selection'|'midnight'|'shake'|'konami'|'hire'|'copy'|'terminal'|'not-found';
export type Interaction =
  | {type:'dialogue'; trigger:Trigger; force?:boolean; rarity?:'common'|'uncommon'|'rare'|'legendary'}
  | {type:'speech';kind:'adaptive'|'guide'|'request';id:string;text:string;expression:Expression;expiresAt:number;onShown?:()=>void}
  | {type:'reaction'; expression:Expression; action?:'sleep'|'wake'}
  | {type:'terminal'; source:'keyboard'|'bit'|'touch'}
  | {type:'panel'; panel:'achievements'|'changelog'}
  | {type:'theme'; theme:'light'|'dark'|'system'; manual:boolean}
  | {type:'project'; id:string}
  | {type:'secret'; id:string}
  | {type:'collaboration'} | {type:'copied'};
const listeners = new Set<(event:Interaction)=>void>();
export const emit = (event:Interaction) => { for(const listener of listeners) listener(event); };
export const subscribe = (listener:(event:Interaction)=>void) => {listeners.add(listener);return ()=>{listeners.delete(listener);};};
export const isEditing = (target:EventTarget|null) => target instanceof Element && !!target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]');
