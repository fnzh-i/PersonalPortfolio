import { overlaps, type Box, type Curve, type Point } from '../bitMovement.ts';
export type NavigationMode='locked'|'preferred'|'dynamic'|'fallback';
export type Candidate={point:Point;size:number;score:number;source:'anchor'|'dynamic'|'current'};
export const spatialConfig={cell:20,dwellMs:10000,exploreMs:30000,improvement:1.15,clearance:12};
export function policy(id:string):NavigationMode {
  return (id==='selected-work-home'||id==='portrait')?'locked':(id.startsWith('experience-')||id.startsWith('context:'))?'dynamic':'preferred';
}
export function sizes(width:number,id:string,slot?:Box):number[]{
  if(id==='selected-work-home')return [width<=600?64:80];
  if(id==='portrait')return width<=600?[64]:[80];
  if(id==='contact-final'){
    const preferred=width>=1200?[200,176,160,128,112,96]:width>=768?[128,112,96]:[110,96];
    // The measured Contact slot caps enlargement; ordinary sizes remain
    // available for safe whitespace fallback when the reserved slot is clipped.
    const fit=slot?Math.min(slot.width,slot.height):Infinity;
    return [...preferred.filter(n=>n<=fit+.5),80,68,60,56,48];
  }
  if(id==='404')return width<=600?[180,64,48]:[210,80,60];
  return width<480?[56,48]:width<1024?[60,48]:[80,68,56];
}
export const contains=(a:Box,b:Box)=>b.x>=a.x&&b.y>=a.y&&b.x+b.width<=a.x+a.width&&b.y+b.height<=a.y+a.height;
export const inflate=(b:Box,n:number):Box=>({x:b.x-n,y:b.y-n,width:b.width+2*n,height:b.height+2*n});
// Entire SVG, status dot, ±12° rotation, hover, spring overshoot and wake lift.
// SVG's internal 20-unit body inset absorbs most deformation; reserve extra above it.
export function envelopeMargins(size:number){const scale=Math.max(1,size/80);return {side:4*scale,top:12*scale,bottom:4*scale};}
export function envelope(p:Point,size:number):Box{
  const {side,top,bottom}=envelopeMargins(size);
  return {x:p.x-side,y:p.y-top,width:size+2*side,height:size+top+bottom};
}
export function contactAnchorPoint(slot:Box,size:number):Point{
  return {x:slot.x+(slot.width-size)/2,y:slot.y+(slot.height-size)/2};
}
export function centerInBox(point:Point,boxSize:number,size:number):Point{
  return {x:point.x+(boxSize-size)/2,y:point.y+(boxSize-size)/2};
}
/** Enlarged Contact BIT travels at the ordinary rig size; only settle larger. */
export function contactTravel(from:Point,fromSize:number,to:Point,toSize:number){
  const size=Math.min(80,fromSize,toSize);
  return {size,from:centerInBox(from,fromSize,size),to:centerInBox(to,toSize,size)};
}
export function safe(p:Point,size:number,region:Box,obstacles:Box[]):boolean {
  const b=envelope(p,size);return contains(region,b)&&!obstacles.some(o=>overlaps(b,o));
}
export function clip(a:Box,b:Box):Box {
  const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y);
  return {x,y,width:Math.max(0,Math.min(a.x+a.width,b.x+b.width)-x),height:Math.max(0,Math.min(a.y+a.height,b.y+b.height)-y)};
}
export type Grid={region:Box;cell:number;cols:number;rows:number;cells:Uint8Array;spaces:Box[]};
export function occupancy(region:Box,obstacles:Box[],cell=20,restricted:Box[]=[],preferred:Box[]=[]):Grid {
  const cols=Math.max(0,Math.floor(region.width/cell)),rows=Math.max(0,Math.floor(region.height/cell)),cells=new Uint8Array(cols*rows),spaces:Box[]=[];
  const heights=new Array<number>(cols).fill(0);
  for(let y=0;y<rows;y++){
    for(let x=0;x<cols;x++){
      const b={x:region.x+x*cell,y:region.y+y*cell,width:cell,height:cell};
      const reserved=restricted.some(o=>overlaps(b,o)),blocked=reserved||obstacles.some(o=>overlaps(b,o));
      // 0 available, 1 occupied, 2 restricted, 3 preferred (still available).
      cells[y*cols+x]=reserved?2:blocked?1:preferred.some(o=>overlaps(b,o))?3:0;heights[x]=blocked?0:heights[x]+1;
    }
    // Histogram stack enumerates empty rectangles in O(rows * columns).
    const stack:number[]=[];
    for(let x=0;x<=cols;x++){
      const h=x===cols?0:heights[x];
      while(stack.length&&heights[stack.at(-1)!]>h){
        const index=stack.pop()!,height=heights[index],left=stack.length?stack.at(-1)!+1:0;
        if((x-left)*cell>=40&&height*cell>=40)spaces.push({x:region.x+left*cell,y:region.y+(y-height+1)*cell,width:(x-left)*cell,height:height*cell});
      }
      stack.push(x);
    }
  }
  return {region,cell,cols,rows,cells,spaces:spaces.sort((a,b)=>b.width*b.height-a.width*a.height).slice(0,96)};
}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function destinations(grid:Grid,size:number,obstacles:Box[],current:Point,preferred:Point,visited:Point[]):Candidate[]{
  const candidates:Candidate[]=[],seen=new Set<string>(),diagonal=Math.hypot(grid.region.width,grid.region.height)||1;
  const {side,top,bottom}=envelopeMargins(size);
  for(const space of grid.spaces)for(const [u,v] of [[.5,.5],[0,0],[1,0],[0,1],[1,1]]){
    const point={x:space.x+side+(space.width-size-2*side)*u,y:space.y+top+(space.height-size-top-bottom)*v};
    const key=`${Math.round(point.x/12)},${Math.round(point.y/12)}`;
    if(seen.has(key)||!safe(point,size,grid.region,obstacles))continue;seen.add(key);
    const b=envelope(point,size);
    const gap=obstacles.reduce((d,o)=>Math.min(d,Math.hypot(Math.max(o.x-b.x-b.width,b.x-o.x-o.width,0),Math.max(o.y-b.y-b.height,b.y-o.y-o.height,0))),diagonal);
    const clearance=Math.min(1,gap/100),proximity=1-Math.min(1,distance(point,current)/diagonal),area=Math.min(1,space.width*space.height/(grid.region.width*grid.region.height||1)),composition=1-Math.min(1,distance(point,preferred)/diagonal),novelty=visited.length?Math.min(1,Math.min(...visited.map(p=>distance(p,point)))/160):1;
    const score=.30*clearance+.25+.15*proximity+.15*area+.10*composition+.05*novelty;
    candidates.push({point,size,score,source:'dynamic'});
  }
  return candidates.sort((a,b)=>b.score-a.score);
}
// A Bezier remains inside its control hull. Recursive hull bounds provide a
// conservative continuous test, rather than accepting gaps between sampled frames.
export function trajectorySafe(curve:Curve,size:number,region:Box,obstacles:Box[],depth=0):boolean {
  const pts=[curve.from,curve.c1,curve.c2,curve.to],xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const {side,top,bottom}=envelopeMargins(size);
  const hull={x:Math.min(...xs)-side,y:Math.min(...ys)-top,width:Math.max(...xs)-Math.min(...xs)+size+2*side,height:Math.max(...ys)-Math.min(...ys)+size+top+bottom};
  if(contains(region,hull)&&!obstacles.some(o=>overlaps(hull,o)))return true;
  if(depth>=12||!safe(curve.from,size,region,obstacles)||!safe(curve.to,size,region,obstacles))return false;
  const mid=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const a=mid(curve.from,curve.c1),b=mid(curve.c1,curve.c2),c=mid(curve.c2,curve.to),d=mid(a,b),e=mid(b,c),m=mid(d,e);
  return trajectorySafe({from:curve.from,c1:a,c2:d,to:m},size,region,obstacles,depth+1)&&trajectorySafe({from:m,c1:e,c2:c,to:curve.to},size,region,obstacles,depth+1);
}
