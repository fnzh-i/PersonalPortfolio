import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTheme } from '../../context/theme';
import { CONTACT_EMAIL } from '../../config/site';
import { config, TAGLINE } from './config';
import { achievementStore } from './achievements';
import { achievementText, executeCommand, publicCommands } from './commands';
import { emit } from './events';
import FeatureDialog from './FeatureDialog';
let welcomed=false;
export default function DeveloperTerminal({onClose}:{onClose:()=>void}){
  const [output,setOutput]=useState<string[]>(()=>{const text=welcomed||achievementStore.hasVisitedTerminal?'Welcome back, fellow process.\nStill no root access.':"You found the terminal.\n\nUnfortunately, there is no production access here.\n\nType 'help' to get started.";return `FN.SH Shell [v1.0.0]\n\n${TAGLINE}\n\n${text}`.split('\n');});
  const [value,setValue]=useState('');const [retro,setRetro]=useState(false);const [contact,setContact]=useState(false);
  const history=useRef<string[]>([]);const cursor=useRef(0);const draft=useRef('');const input=useRef<HTMLInputElement>(null);const log=useRef<HTMLDivElement>(null);const exitTimer=useRef(0);
  const {setPreference}=useTheme();const navigate=useNavigate();
  useEffect(()=>{welcomed=true;achievementStore.hasVisitedTerminal=true;input.current?.focus();return()=>clearTimeout(exitTimer.current);},[]);
  useEffect(()=>{log.current?.scrollTo({top:log.current.scrollHeight});},[output]);
  const append=(lines:string[])=>setOutput(previous=>[...previous,...lines.flatMap(line=>line.split('\n'))].slice(-config.terminal.maxOutput));
  const run=(raw=value)=>{
    if(!raw.trim())return;
    const command=raw.slice(0,500);history.current=[...history.current,command].slice(-config.terminal.maxHistory);cursor.current=history.current.length;draft.current='';setValue('');
    const result=executeCommand(command);
    if(result.secret){achievementStore.secret(result.secret);emit({type:'secret',id:result.secret});}
    if(result.action==='clear'){setOutput([]);setContact(false);}else append([`visitor@fnsh:~$ ${command}`,result.action==='achievements'?achievementText():result.text]);
    if(result.action==='exit'){exitTimer.current=window.setTimeout(onClose,180);return;}
    if(result.action==='hire'){setContact(true);emit({type:'collaboration'});}
    if(result.action==='changelog')emit({type:'panel',panel:'changelog'});
    if(result.action==='achievements')emit({type:'panel',panel:'achievements'});
    if(result.action==='retro')setRetro(true);if(result.action==='normal')setRetro(false);
    if(result.theme)setPreference(result.theme);
    if(result.action==='sleep'||result.action==='wake')emit({type:'reaction',expression:result.action==='sleep'?'sleeping':'waking',action:result.action});
    if(result.action==='bit'||result.action==='dance')emit({type:'reaction',expression:result.action==='dance'?'excited':'curious'});
    if(result.route){if(result.route==='https://github.com/fnzh-i'){achievementStore.unlock('source-curious');window.open(result.route,'_blank','noopener,noreferrer');}else{if(result.route.startsWith('/projects/'))emit({type:'project',id:result.route.split('/')[2]});navigate(result.route);onClose();}}
    input.current?.focus();
  };
  return <FeatureDialog title="FN.SH Shell / v1.0.0" onClose={onClose} retro={retro}>
    <div className="terminal-output" ref={log} role="region" aria-label="Terminal output" tabIndex={0}>{output.map((line,i)=><pre key={i}>{line||' '}</pre>)}{contact&&<a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>Send an email ↗</a>}</div>
    <form className="terminal-input" onSubmit={e=>{e.preventDefault();run();}}><label htmlFor="shell-input">visitor@fnsh:~$</label><input id="shell-input" ref={input} aria-label="Terminal command" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={500} value={value} onChange={e=>setValue(e.target.value)} onKeyDown={e=>{
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(cursor.current===history.current.length)draft.current=value;cursor.current=Math.min(history.current.length,Math.max(0,cursor.current+(e.key==='ArrowUp'?-1:1)));setValue(history.current[cursor.current]??draft.current);}
      if(e.key==='Tab'&&!e.shiftKey&&value&&!value.includes(' ')){const matches=Object.keys(publicCommands).filter(c=>c.startsWith(value.toLowerCase()));if(matches.length){e.preventDefault();if(matches.length===1)setValue(matches[0]+' ');else append([matches.join('  ')]);}}
      if(e.ctrlKey&&e.key.toLowerCase()==='l'){e.preventDefault();setOutput([]);setContact(false);}
    }}/><button type="submit">Run ↵</button></form>
    <div className="terminal-suggestions" aria-label="Command suggestions">{['help','projects','achievements','changelog','secrets'].map(c=><button key={c} type="button" onClick={()=>run(c)}>{c}</button>)}</div>
    <p className="terminal-help">Simulated shell · ↑↓ history · Tab complete · Esc close</p>
  </FeatureDialog>;
}
