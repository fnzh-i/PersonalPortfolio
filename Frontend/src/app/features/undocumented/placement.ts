import { overlaps, type Box } from '../../components/mascot/bitMovement.ts';
export function bubblePosition(bit:Box,width:number,height:number,viewport:Box,obstacles:Box[]):Box|null{
  const gap=14;
  const cx=bit.x+bit.width/2-width/2,cy=bit.y+bit.height/2-height/2;
  const candidates=[{x:cx,y:bit.y-height-gap},{x:cx,y:bit.y+bit.height+gap},{x:bit.x-width-gap,y:cy},{x:bit.x+bit.width+gap,y:cy}];
  // Slide along each nearby side before giving up. All candidates remain
  // within conversational distance and must pass the full obstacle check.
  for(const distance of [gap,gap+24,gap+48,gap+80])for(const shift of [-.25,.25,-.5,.5]){
    candidates.push({x:cx+width*shift,y:bit.y-height-distance},{x:cx+width*shift,y:bit.y+bit.height+distance},{x:bit.x-width-distance,y:cy+height*shift},{x:bit.x+bit.width+distance,y:cy+height*shift});
  }
  for(const p of candidates){const box={x:Math.max(viewport.x,Math.min(p.x,viewport.x+viewport.width-width)),y:p.y,width,height};if(box.y<viewport.y||box.y+height>viewport.y+viewport.height||width>viewport.width||overlaps(box,bit)||obstacles.some(o=>overlaps(box,o)))continue;return box;}
  return null;
}
