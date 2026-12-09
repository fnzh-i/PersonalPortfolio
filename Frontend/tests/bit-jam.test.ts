import test from 'node:test';
import assert from 'node:assert/strict';
import { musicSession, MusicClock } from '../src/app/services/musicRhythm.ts';
import { BitController } from '../src/app/components/mascot/bitEngine.ts';
import { dancePose, dancePatterns } from '../src/app/components/mascot/bitJam.ts';
import type { PresenceSnapshot } from '../src/app/types/lanyard.ts';
const fixture=():PresenceSnapshot=>({connection:'live',stale:false,updatedAt:1000,data:{user:{id:'x',username:'x',displayName:'x'},status:'online',devices:[],activities:[],spotify:{song:'one',artist:'artist',album:'album',start:1000,end:10000}}});
test('music detection rejects expiry, future, stale, disconnected and offline snapshots',()=>{
 const s=fixture();assert.ok(musicSession(s,2000));assert.equal(musicSession(s,10000),null);assert.equal(musicSession(s,900),null);assert.equal(musicSession(s,400000),null);
 for(const connection of ['reconnecting','unavailable','network-offline','hidden'] as const)assert.equal(musicSession({...s,connection},2000),null);
 assert.equal(musicSession({...s,stale:true},2000),null);s.data!.status='offline';assert.equal(musicSession(s,2000),null);
});
test('allowlisted listening only; missing Spotify and unsupported activities stay idle',()=>{
 const s=fixture();s.data!.spotify=null;assert.equal(musicSession(s,2000),null);
 s.data!.activities=[{id:'a',name:'Apple Music',type:2,details:'song',state:'artist'}];assert.ok(musicSession(s,2000));
 s.data!.activities[0].type=0;assert.equal(musicSession(s,2000),null);s.data!.activities[0].type=2;s.data!.activities[0].name='Game';assert.equal(musicSession(s,2000),null);
});
test('persistent jam outranks inactivity, reactions recover and ending music resolves sleep',()=>{
 const c=new BitController();assert.equal(c.resolve(100000,'jamming'),'listening');assert.equal(c.lastInteraction,0);c.react('curious',100000,500,true,'visitor');assert.equal(c.resolve(100001,'jamming'),'curious');assert.equal(c.resolve(100600,'jamming'),'listening');assert.equal(c.resolve(100601,'idle'),'sleeping');
});
test('clock remains continuous for duplicates and track changes; tempo eases; no BPM uses 108',()=>{
 const c=new MusicClock();assert.equal(c.read(0).bpm,108);const a=c.read(1000);assert.equal(c.read(1000).beat,a.beat);const b=c.read(1016,180);assert.ok(b.bpm>108&&b.bpm<112);assert.ok(b.beat>a.beat&&b.beat-a.beat<.04);assert.equal(b.source,'tempo');
});
test('all patterns have bounded finite motion across slow, normal and half-time tempos',()=>{
 for(const pattern of dancePatterns)for(const bpm of [60,108,180])for(let beat=0;beat<64;beat+=.125){const p=dancePose(beat,bpm,pattern);assert.ok([p.x,p.y,p.tilt,p.sx,p.sy].every(Number.isFinite));assert.ok(Math.abs(p.x)<=4&&Math.abs(p.y)<=10&&Math.abs(p.tilt)<=6);assert.ok(p.sx>=.95&&p.sx<=1.05&&p.sy>=.94&&p.sy<=1.07);}
});
