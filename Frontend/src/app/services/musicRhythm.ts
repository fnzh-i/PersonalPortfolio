import type { PresenceSnapshot } from '../types/lanyard.ts';

export const musicProviders = ['spotify', 'apple music', 'youtube music'] as const;
export type MusicSession = { trackId:string; start?:number; end?:number };
export function musicSession(snapshot:PresenceSnapshot, now:number):MusicSession|null {
  if(snapshot.stale || !['live','polling'].includes(snapshot.connection) || snapshot.updatedAt===null || now<snapshot.updatedAt || now-snapshot.updatedAt>300000 || snapshot.data?.status==='offline')return null;
  const valid=(start?:number,end?:number)=>(start===undefined||start<=now)&&(end===undefined||end>now)&&(start===undefined||end===undefined||end>start);
  const song=snapshot.data?.spotify;
  if(song&&valid(song.start,song.end))return {trackId:song.trackId??`${song.artist}:${song.song}`,start:song.start,end:song.end};
  const activity=snapshot.data?.activities.find(a=>a.type===2 && musicProviders.some(name=>name===a.name.toLowerCase()) && !!a.details && !!a.state && valid(a.start,a.end));
  return activity?{trackId:`${activity.name}:${activity.details}:${activity.state}`,start:activity.start,end:activity.end}:null;
}
// A sampled clock, never an animation loop. Presence has no BPM or beat positions.
// Its phase survives track changes; lab tempo is approximate, never verified beats.
export class MusicClock {
  private previous:number|null=null;
  private position=0;
  private tempo=108;
  read(now:number,bpm?:number) {
    const dt=this.previous===null?0:Math.max(0,now-this.previous);
    this.previous=now;
    const target=Number.isFinite(bpm)?Math.max(60,Math.min(180,bpm!)):108;
    const old=this.tempo;
    this.tempo+=(target-this.tempo)*(1-Math.exp(-dt/800));
    this.position+=dt*(old+this.tempo)/120000;
    return {bpm:this.tempo,beat:this.position,beatPhase:this.position%1,source:bpm===undefined?'procedural' as const:'tempo' as const};
  }
}
export const musicClock=new MusicClock();
