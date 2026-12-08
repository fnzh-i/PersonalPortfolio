import { useState } from 'react';
import { CONTACT_EMAIL } from '../../config/site';
import { config } from './config';
import { emit } from './events';
export default function CollaborationAction(){
  const [ready,setReady]=useState(false);const [copy,setCopy]=useState('');
  const copyEmail=async()=>{try{if(!navigator.clipboard?.writeText)throw new Error('unavailable');await navigator.clipboard.writeText(CONTACT_EMAIL);setCopy('Copied. The first move is yours.');emit({type:'copied'});}catch{setCopy(`Copy unavailable. Select the email address: ${CONTACT_EMAIL}`);}};
  return <div className="collaboration" data-bit-obstacle="hard">
    {config.contact.available&&<p className="eyebrow">AVAILABLE FOR WORK</p>}
    <h3>{ready?'Connection established.':"Let's build something."}</h3>
    <p>{ready?'Excellent decision. BIT approves.':'Currently accepting projects, opportunities, and interesting problems.'}</p>
    <div className="secret-actions">{ready?<a className="button" href={`mailto:${CONTACT_EMAIL}`}>Send an email ↗</a>:<button className="button" type="button" onClick={()=>{setReady(true);emit({type:'collaboration'});}}>{config.contact.label}</button>}<button type="button" onClick={()=>void copyEmail()}>Copy email</button></div>
    <p className="eyebrow">{ready?'STATUS: READY FOR HUMAN INTERACTION':'No npm install required.'}</p><p className="copy-result" role="status">{copy}</p>
  </div>;
}
