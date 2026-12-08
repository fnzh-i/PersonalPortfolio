import test from 'node:test';
import assert from 'node:assert/strict';
import { occupancy, destinations, safe, trajectorySafe, policy, sizes, envelope } from '../src/app/components/mascot/spatial/geometry.ts';
const region={x:0,y:0,width:500,height:400};
test('hybrid policies lock Selected Work and allow row whitespace discovery',()=>{
 assert.equal(policy('selected-work-home'),'locked');assert.equal(policy('portrait'),'locked');assert.deepEqual(sizes(390,'portrait'),[64]);assert.deepEqual(sizes(1440,'portrait'),[80]);assert.equal(policy('experience-education'),'dynamic');assert.equal(policy('contact-final'),'preferred');assert.deepEqual(sizes(390,'selected-work-home'),[64]);assert.equal(sizes(320,'contact-final').at(-1),48);
});
test('complete envelope protects status dot, wake and animation beyond body center',()=>{
 assert.equal(safe({x:50,y:50},80,region,[{x:129,y:42,width:12,height:12}]),false);
 assert.equal(safe({x:50,y:8},80,region,[]),false);assert.equal(envelope({x:50,y:50},80).y,38);
});
test('histogram discovers multiple clear spaces and returns only valid normalized candidates',()=>{
 const obs=[{x:200,y:0,width:80,height:400}],grid=occupancy(region,obs);
 const list=destinations(grid,60,obs,{x:30,y:30},{x:420,y:50},[]);
 assert.ok(list.length>1);assert.ok(list.some(c=>c.point.x<200));assert.ok(list.some(c=>c.point.x>280));
 for(const c of list){assert.ok(safe(c.point,c.size,region,obs));assert.ok(c.score>=0&&c.score<=1);}
 assert.deepEqual(destinations(grid,60,obs,{x:30,y:30},{x:420,y:50},[]),list);
});
test('dense regions have no candidates and narrow empty strips never force a placement',()=>{
 assert.equal(destinations(occupancy(region,[region]),32,[region],{x:0,y:0},{x:0,y:0},[]).length,0);
 assert.equal(destinations(occupancy({x:0,y:0,width:30,height:400},[]),32,[],{x:0,y:0},{x:0,y:0},[]).length,0);
});
test('continuous trajectory validation rejects thin obstacles between samples and curved detours outside viewport',()=>{
 const curve={from:{x:30,y:160},c1:{x:130,y:50},c2:{x:330,y:50},to:{x:400,y:160}};
 assert.ok(trajectorySafe(curve,40,region,[]));assert.equal(trajectorySafe(curve,40,region,[{x:210,y:0,width:.1,height:400}]),false);
 assert.equal(trajectorySafe({...curve,c1:{x:30,y:-400}},40,region,[]),false);
});

test('grid distinguishes occupied, restricted and preferred cells without blocking preferred whitespace',()=>{
 const grid=occupancy({x:0,y:0,width:80,height:80},[{x:0,y:0,width:20,height:20}],20,[{x:20,y:0,width:20,height:20}],[{x:40,y:0,width:20,height:20}]);
 assert.deepEqual(Array.from(grid.cells.slice(0,4)),[1,2,3,0]);assert.ok(grid.spaces.some(b=>b.x>=40));
});
