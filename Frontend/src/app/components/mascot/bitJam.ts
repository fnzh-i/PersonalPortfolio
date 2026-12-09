import type { Expression } from './bitEngine.ts';
export const dancePatterns=['head-bop','side-groove','chill-sway','happy-bounce','alternating-groove','closed-eye','musical-wink','mini-celebration'] as const;
export type DancePattern=typeof dancePatterns[number];
export type JamSettings={playing:boolean;bpm?:number;pattern?:DancePattern;intensity?:number;amplitude?:number;particles?:number;lifetime?:number;speed?:number;track?:number;failure?:'none'|'stale'|'disconnected'};
export function dancePose(beat:number,bpm:number,pattern?:DancePattern){
  const index=pattern?dancePatterns.indexOf(pattern):Math.floor(beat/8)%dancePatterns.length;
  const p=beat*(bpm>150?.5:1)*Math.PI*2;
  const chill=bpm<80||index===2||index===5;
  const strong=index===3||index===7;
  const bounce=(1-Math.cos(p))/2;
  const expression:Expression=index===6&&beat%8<1?'wink':index===5?'sleepy':index===4?'focused':strong?'happy':'listening';
  return {x:Math.sin(p/4)*(chill?2:4),y:(strong?-8:-4)*bounce+(index===7?-2*Math.sin(p*2):0),tilt:Math.sin(p/4)*(chill?3:6),sx:1+Math.cos(p)*(strong?.045:.025),sy:1-Math.cos(p)*(strong?.06:.035),expression,index};
}
