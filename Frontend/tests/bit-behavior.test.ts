import test from 'node:test';
import assert from 'node:assert/strict';
import {ScrollIntent,EpisodeGate} from '../src/app/components/mascot/bitBehavior.ts';
import {BitController} from '../src/app/components/mascot/bitEngine.ts';
import {GuideSession} from '../src/app/features/undocumented/guideSession.ts';

test('normalized velocity consensus across 60/120Hz, mobile/desktop and signed direction',()=>{
  for(const height of [400,900,1440])for(const frame of [1000/60,1000/120])for(const sign of [-1,1]){
    const intent=new ScrollIntent();intent.reset(3000,0);let state;
    for(let t=frame;t<380;t+=frame)state=intent.sample(3000+sign*height*3*t/1000,t,height,true);
    assert.equal(state?.fast,true);assert.equal(state?.direction,sign);
    for(let t=400;t<900;t+=frame)state=intent.sample(3000+sign*height*(1.2+.15*(t-400)/1000),t,height,true);
    assert.equal(state?.fast,false);
    assert.deepEqual(intent.settle(3000,900),{fast:false,settled:true,direction:0});
  }
});
test('normal reading, route jumps, resize/background resets and exceptional genuine flick',()=>{
  const intent=new ScrollIntent();intent.reset(0,0);
  for(let t=20;t<500;t+=20)assert.equal(intent.sample(t*.12,t,900,true).fast,false);
  assert.equal(intent.sample(1900,510,900,false).fast,false);
  assert.equal(intent.sample(2800,530,900,true).fast,true);
  assert.equal(intent.sample(3200,2000,900,true).fast,false);
});
test('one warning per episode with cooldown and conservative rearm',()=>{
  const gate=new EpisodeGate();assert.equal(gate.begin(1000,20000),true);assert.equal(gate.begin(1500,20000),false);
  gate.end();assert.equal(gate.begin(5000,20000),false);gate.end();assert.equal(gate.begin(21000,20000),true);
});
test('adaptive reaction preempts passive context but never deliberate visitor pose; expires to activity',()=>{
  const c=new BitController();c.react('happy',0,1200,false,'context');assert.equal(c.react('dizzy',100,650,false,'adaptive'),true);
  assert.equal(c.react('dizzy',250,650,false,'adaptive'),true);assert.equal(c.reaction?.started,100);
  assert.equal(c.react('proud',350,900,false,'context'),false);
  assert.equal(c.resolve(400,'jamming'),'dizzy');
  c.react('happy',500,400,true,'visitor');assert.equal(c.react('hesitant',600,450,false,'adaptive'),false);
  assert.equal(c.resolve(901,'jamming'),'listening');
});
test('guide session records actual delivery only, scopes identities to route and deduplicates shared regions',()=>{
  const session=new GuideSession();
  assert.equal(session.eligible('/','intro',0),true);assert.equal(session.eligible('/','intro',500),true);
  session.record('/','intro',500);
  assert.equal(session.eligible('/','intro',20000),false);
  assert.equal(session.eligible('/skills','page-heading',1000),false);
  assert.equal(session.eligible('/skills','page-heading',10500),true);
  session.record('/skills','page-heading',11000);
  assert.equal(session.eligible('/about','page-heading',21000),true);
  session.record('/about','contact',21000);
  assert.equal(session.eligible('/stack','contact',32000),false);
});
