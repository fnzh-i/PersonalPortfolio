import { overlaps, type Box } from '../../components/mascot/bitMovement.ts';
export function bubblePosition(bit:Box,width:number,height:number,viewport:Box,obstacles:Box[]):Box|null{
  const gap=14;
  const candidates=[{x:bit.x+bit.width/2-width/2,y:bit.y-height-gap},{x:bit.x+bit.width/2-width/2,y:bit.y+bit.height+gap},{x:bit.x-width-gap,y:bit.y+bit.height/2-height/2},{x:bit.x+bit.width+gap,y:bit.y+bit.height/2-height/2}];
  for(const p of candidates){const box={x:Math.max(viewport.x,Math.min(p.x,viewport.x+viewport.width-width)),y:p.y,width,height};if(box.y<viewport.y||box.y+height>viewport.y+viewport.height||width>viewport.width||overlaps(box,bit)||obstacles.some(o=>overlaps(box,o)))continue;return box;}
  return null;
}
