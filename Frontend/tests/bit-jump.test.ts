import test from "node:test";
import assert from "node:assert/strict";
import { AnchorStability, anchorDecision, anchorPoint, bitAnchors, chooseAnchor } from "../src/app/components/mascot/bitAnchors.ts";
import { BitJump, bitJumpConfig, jumpCurve } from "../src/app/components/mascot/bitJump.ts";
import { curveVelocity } from "../src/app/components/mascot/bitMovement.ts";

test("registry includes all eight contextual destinations exactly once",()=>{
  const ids=bitAnchors.map(a=>a.id);assert.equal(new Set(ids).size,ids.length);
  for(const id of ['selected-work-home','technical-capabilities-heading','github-heading-right','experience-crowdsource','experience-alphaexplora','experience-fullstack','experience-education','contact-final'])assert.ok(ids.includes(id as typeof ids[number]));
});
test("Selected Work uses the identical center inset of the approved layout",()=>{
  assert.deepEqual(anchorPoint({x:80,y:183.796875,width:128,height:80},80),{x:104,y:187.796875});
  assert.deepEqual(anchorPoint({x:20,y:200,width:76,height:96},64),{x:26,y:216});
});
test("reading regions advance and reverse without reacting to boundary jitter",()=>{
  const entry=(id:'experience-crowdsource'|'experience-alphaexplora',y:number)=>({id,regionBounds:{x:80,y,width:1280,height:300},enabled:true});
  assert.equal(chooseAnchor([entry('experience-crowdsource',150),entry('experience-alphaexplora',450)],900,81,'experience-crowdsource'),'experience-crowdsource');
  assert.equal(chooseAnchor([entry('experience-crowdsource',145),entry('experience-alphaexplora',445)],900,81,'experience-crowdsource'),'experience-crowdsource');
  assert.equal(chooseAnchor([entry('experience-crowdsource',100),entry('experience-alphaexplora',400)],900,81,'experience-crowdsource'),'experience-alphaexplora');
  assert.equal(chooseAnchor([entry('experience-crowdsource',200),entry('experience-alphaexplora',500)],900,81,'experience-alphaexplora'),'experience-crowdsource');
  assert.equal(chooseAnchor([entry('experience-crowdsource',1000)],900,81,null),null);
});
test("destination stability and cooldown retain only the latest candidate",()=>{
  const n=new AnchorStability();assert.equal(n.update('selected-work-home',0,true),'selected-work-home');
  for(const time of [100,240,255])assert.equal(n.update('technical-capabilities-heading',time),'selected-work-home');
  assert.equal(n.update('technical-capabilities-heading',310),'technical-capabilities-heading');
  n.update('github-heading-right',330);n.update('experience-alphaexplora',350);n.update('github-heading-right',430);
  assert.equal(n.update('github-heading-right',590),'technical-capabilities-heading');
  assert.equal(n.update('github-heading-right',630),'github-heading-right');
});
test("jump phases anticipate, fly, land and settle back into master proportions",()=>{
  const jump=new BitJump({x:80,y:300});jump.start({x:400,y:400},0);
  assert.equal(jump.sample(0).scaleY,1);assert.equal(jump.phase,'observing');
  assert.ok(jump.sample(100).scaleY<1);assert.equal(jump.phase,'anticipating');
  assert.ok(jump.sample(260).scaleY>1);assert.equal(jump.phase,'airborne');
  const landing=bitJumpConfig.awarenessMs+bitJumpConfig.anticipationMs+jump.flightMs;
  assert.ok(jump.sample(landing+1).scaleY<1);assert.equal(jump.phase,'landing');assert.deepEqual(jump.position,{x:400,y:400});
  jump.sample(landing+150);assert.equal(jump.phase,'settling');
  const pose=jump.sample(landing+400);assert.equal(jump.phase,'resting');assert.deepEqual([pose.scaleX,pose.scaleY,pose.lift,pose.tilt],[1,1,0,0]);assert.deepEqual(jump.velocity,{x:0,y:0});
});
test("interrupted jumps continue at their actual position and velocity without queued hops",()=>{
  const jump=new BitJump({x:100,y:300});jump.start({x:600,y:450},0);jump.sample(370);
  const position={...jump.position},velocity={...jump.velocity};jump.start({x:240,y:600},370);
  assert.deepEqual(jump.position,position);assert.equal(jump.phase,'airborne');jump.sample(370);
  assert.deepEqual(jump.position,position);assert.ok(Math.abs(jump.velocity.x-velocity.x)<1e-9);assert.ok(Math.abs(jump.velocity.y-velocity.y)<1e-9);
  for(let i=0;i<20;i++){jump.sample(380+i*40);jump.start({x:200+i*10,y:350+i*5},380+i*40);}
  const final={...jump.target};jump.sample(3000);assert.deepEqual(jump.position,final);assert.equal(jump.phase,'resting');
});
test("arcs adapt to distance and normalized interrupted tangents",()=>{
  const short=new BitJump({x:100,y:400}),long=new BitJump({x:100,y:400});short.start({x:130,y:430},0);long.start({x:650,y:600},0);
  assert.ok(short.flightMs<long.flightMs);assert.ok(short.curve!.c1.y>long.curve!.c1.y);
  const curve=jumpCurve({x:100,y:200},{x:400,y:500},{x:.1,y:-.2},500,80),v=curveVelocity(curve,0,500);assert.ok(Math.abs(v.x-.1)<1e-10&&Math.abs(v.y+.2)<1e-10);
});

test("moving an airborne destination retains presentation and the original landing deadline",()=>{
  const jump=new BitJump({x:100,y:300});jump.start({x:500,y:500},0);
  const deadline=bitJumpConfig.awarenessMs+bitJumpConfig.anticipationMs+jump.flightMs;
  jump.sample(340);const position={...jump.position},velocity={...jump.velocity};jump.retarget({x:520,y:520},350);
  assert.deepEqual(jump.position,position);assert.ok(Math.abs(jump.started+jump.flightMs-deadline)<1e-8);jump.sample(350);
  assert.deepEqual(jump.position,position);assert.ok(Math.abs(jump.velocity.x-velocity.x)<1e-8&&Math.abs(jump.velocity.y-velocity.y)<1e-8);
});

test("new landing contexts replace obsolete landing contexts without overriding stronger visitor reactions",async()=>{
  const {BitController}=await import('../src/app/components/mascot/bitEngine.ts');const c=new BitController();
  c.react('proud',0,1100,false,'context');assert.ok(c.react('coding',400,1100,false,'context'));assert.equal(c.resolve(500,'listening'),'coding');
  c.react('excited',600,900,true,'visitor');assert.equal(c.react('thinking',700,1100,false,'context'),false);assert.equal(c.resolve(800,'listening'),'excited');assert.equal(c.resolve(1600,'listening'),'listening');
});

test("near-tie is reported separately from committed anchor and cooldown has an exact wake deadline",()=>{
  const entries=[{id:'experience-crowdsource' as const,regionBounds:{x:80,y:120,width:1200,height:300},enabled:true},{id:'experience-alphaexplora' as const,regionBounds:{x:80,y:460,width:1200,height:300},enabled:true}];
  const decision=anchorDecision(entries,900,81,'experience-crowdsource');
  assert.equal(decision.ambiguous,true);assert.equal(decision.id,'experience-crowdsource');
  const n=new AnchorStability();n.update('portrait',0,true);
  n.update('selected-work-home',20);
  assert.equal(n.pending,true);assert.equal(n.nextWake(20),280);
  n.update('portrait',90);assert.equal(n.pending,false);
  n.update('selected-work-home',100);assert.equal(n.update('selected-work-home',299),'portrait');
  assert.equal(n.update('selected-work-home',300),'selected-work-home');assert.equal(n.pending,false);
});

test("validated retarget uses the remaining flight duration, not a new animation clock",()=>{
  const jump=new BitJump({x:80,y:320});jump.start({x:520,y:580},0);jump.sample(430);
  const point={...jump.position},velocity={...jump.velocity};
  const now=430,target={x:310,y:430},duration=jump.retargetDuration(now);
  const route=jumpCurve(point,target,velocity,duration,60);
  jump.retarget(target,now,route);jump.sample(now);
  assert.deepEqual(jump.position,point);
  assert.ok(Math.abs(jump.velocity.x-velocity.x)<1e-9);
  assert.ok(Math.abs(jump.velocity.y-velocity.y)<1e-9);
  assert.equal(jump.flightMs,duration);assert.equal(jump.curve,route);
  jump.sample(now+duration+bitJumpConfig.landingMs+bitJumpConfig.settlingMs+1);
  assert.deepEqual(jump.position,target);assert.equal(jump.phase,'resting');
});

test("semantic contexts use safe dynamic placement rather than a fabricated locked anchor",async()=>{
 const {policy}=await import('../src/app/components/mascot/spatial/geometry.ts');
 assert.equal(policy('context:project-detail'),'dynamic');
 assert.equal(policy('portrait'),'locked');assert.equal(policy('selected-work-home'),'locked');
});
