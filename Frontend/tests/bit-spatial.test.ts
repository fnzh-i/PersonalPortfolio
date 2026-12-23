import test from 'node:test';
import assert from 'node:assert/strict';
import { occupancy, destinations, safe, trajectorySafe, policy, sizes, envelope, contactAnchorPoint, contactTravel } from '../src/app/components/mascot/spatial/geometry.ts';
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

test('Contact alone has an enlargement ladder capped by its actual measured inward slot',()=>{
 const slot={x:800,y:200,width:232,height:230};
 assert.equal(sizes(1440,'contact-final',slot)[0],200);
 assert.equal(sizes(1024,'contact-final',{...slot,width:156,height:154})[0],128);
 assert.equal(sizes(390,'contact-final',{...slot,width:126,height:126})[0],110);
 assert.equal(sizes(390,'contact-final',{...slot,width:101,height:106})[0],96);
 assert.equal(sizes(1440,'contact-final',{...slot,width:100,height:90})[0],80);
 assert.equal(sizes(320,'contact-final').at(-1),48);
 assert.equal(sizes(1440,'portrait')[0],80);assert.equal(sizes(1440,'selected-work-home')[0],80);
 assert.deepEqual(contactAnchorPoint(slot,200),{x:816,y:215});
});
test('enlarged Contact clearance includes proportional animated overflow and rejects thin adjacent obstacles',()=>{
 const point={x:100,y:100},room={x:0,y:0,width:500,height:500};
 assert.deepEqual(envelope(point,200),{x:90,y:70,width:220,height:240});
 assert.ok(safe(point,200,room,[]));
 assert.equal(safe(point,200,room,[{x:175,y:78,width:10,height:5}]),false);
 assert.equal(safe(point,200,room,[{x:306,y:180,width:5,height:10}]),false);
 assert.equal(safe(point,200,{x:0,y:85,width:500,height:415},[]),false);
});
test('Contact travel uses a normal rig and preserves the center on both enlargement and departure',()=>{
 const from={x:40,y:200},to={x:310,y:100};
 const entering=contactTravel(from,80,to,200);
 assert.deepEqual(entering,{size:80,from,to:{x:370,y:160}});
 const departing=contactTravel(to,200,from,80);
 assert.deepEqual(departing,{size:80,from:{x:370,y:160},to:from});
 const room={x:0,y:0,width:600,height:500};
 const path={from:entering.from,c1:{x:200,y:100},c2:{x:300,y:100},to:entering.to};
 assert.ok(trajectorySafe(path,entering.size,room,[]));
 assert.equal(trajectorySafe(path,200,room,[]),true);
 assert.ok(safe(to,200,room,[]));
 const obstruction={x:225,y:260,width:5,height:10};
 assert.ok(trajectorySafe(path,80,room,[obstruction]));
 assert.equal(trajectorySafe(path,200,room,[obstruction]),false);
});
