import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BitController, expressions, flatten, gazeFor, path, poseFor, presenceActivity, Springs, POSE } from "../src/app/components/mascot/bitEngine.ts";
import type { PresenceSnapshot } from "../src/app/types/lanyard.ts";

test("master assets and resting rig preserve the approved geometry",()=>{
  for(const name of ["original-light","original-dark"]){const svg=readFileSync(new URL(`../public/bit/${name}.svg`,import.meta.url),"utf8");for(const geometry of ['viewBox="0 0 140 140"','x="20" y="20" width="100" height="100" rx="22"','x="42" y="58" width="9" height="24" rx="4.5"','d="M76 70 H96"','cx="120" cy="20" r="7"'])assert.ok(svg.includes(geometry));}
  const p=poseFor("idle");assert.deepEqual([p.left.points[0],p.left.points[1],p.left.points[6],p.left.points[7],p.left.width],[46.5,62.5,46.5,77.5,9]);assert.equal(p.right.width,7);
});
test("every expression shares finite facial topology, contained features and bounded body motion",()=>{
  for(const name of expressions){const p=poseFor(name),v=flatten(p);assert.equal(v.length,42);assert.ok(v.every(Number.isFinite));assert.ok(Math.abs(p.tilt)<=12);assert.ok(Math.abs(p.lift)<=10);for(const eye of [p.left,p.right]){assert.match(path(eye.points),/^M.+ C/);assert.equal(eye.points.length,8);for(const n of [...eye.points,...eye.extra])assert.ok(n>=30&&n<=105,`${name}: ${n}`);}}
});
test("all ordered expression transitions settle and interruptions preserve rendered values and velocity",()=>{
  for(const start of expressions)for(const end of expressions){const spring=new Springs(flatten(poseFor(start))),target=flatten(poseFor(end));for(let f=0;f<150;f++)spring.step(target,1/60);assert.ok(spring.values.every((v,i)=>Math.abs(v-target[i])<.001),`${start} → ${end}`);}
  const spring=new Springs(flatten(poseFor("idle")));spring.step(flatten(poseFor("happy")),.1);const before=[...spring.values],velocity=[...spring.velocity];const target=flatten(poseFor("error"));assert.deepEqual(spring.values,before);assert.deepEqual(spring.velocity,velocity);spring.step(target,0);assert.deepEqual(spring.values,before);for(let i=0;i<600;i++)spring.step(flatten(poseFor(expressions[i%expressions.length])),i%3?1/60:4,300,12);assert.ok(spring.values.every(Number.isFinite));assert.ok(Math.abs(spring.values[POSE.tilt])<30);
});
test("controller preserves activity, priority, cooldown, latest completion and sleep/wake",()=>{
  const c=new BitController();assert.equal(c.resolve(10,"listening"),"listening");assert.ok(c.react("happy",20,500));assert.equal(c.resolve(30,"coding"),"happy");assert.equal(c.react("curious",40),false);assert.equal(c.react("happy",50),false);assert.ok(c.react("error",60,1000));assert.equal(c.resolve(600,"coding"),"error");assert.equal(c.resolve(1061,"coding"),"coding");assert.equal(c.resolve(45000,"listening"),"sleepy");assert.equal(c.resolve(90000,"coding"),"sleeping");c.interact(90001);assert.equal(c.resolve(90002,"listening"),"waking");assert.equal(c.resolve(90800,"listening"),"listening");
});
test("gaze covers all directions, radial limits, neutral and radius exit",()=>{
  for(const dx of [-200,0,200])for(const dy of [-200,0,200]){const g=gazeFor(dx,dy);assert.ok(Math.abs(g.x)<=5&&Math.abs(g.y)<=4&&Math.abs(g.tilt)<=4);assert.equal(Math.sign(g.x),Math.sign(dx));assert.equal(Math.sign(g.y),Math.sign(dy));}assert.deepEqual(gazeFor(321,0),{x:0,y:0,tilt:0});assert.deepEqual(gazeFor(0,0),{x:0,y:0,tilt:0});
});
test("presence uses verified recent activities; Spotify expiry/offline/stale never become errors",()=>{
  const s:PresenceSnapshot={connection:"live",stale:false,updatedAt:1000,data:{user:{id:"x",username:"x",displayName:"x"},status:"online",devices:[],activities:[],spotify:{song:"song",artist:"artist",album:"album",start:1000,end:3000}}};
  assert.equal(presenceActivity(s,2000),"listening");s.data!.activities=[{id:"code",name:"Visual Studio Code",type:0}];assert.equal(presenceActivity(s,2000),"coding");s.stale=true;assert.equal(presenceActivity(s,2000),"idle");s.stale=false;s.data!.status="offline";assert.equal(presenceActivity(s,2000),"idle");s.data!.status="online";s.data!.activities=[];assert.equal(presenceActivity(s,3000),"idle");assert.equal(presenceActivity(s,400000),"idle");s.updatedAt=5000;assert.equal(presenceActivity(s,2000),"idle");
});

