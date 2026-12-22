import type { Expression } from "./bitEngine.ts";
import type { Box, Point } from "./bitMovement";

export const bitAnchors = [
  { id:"portrait", sectionId:"introduction", expression:"idle" },
  { id:"selected-work-home", sectionId:"selected-work", expression:"proud" },
  { id:"technical-capabilities-heading", sectionId:"capabilities", expression:"curious" },
  { id:"github-heading-right", sectionId:"github-activity", expression:"coding" },
  { id:"experience-crowdsource", sectionId:"experience", expression:"focused", row:0 },
  { id:"experience-alphaexplora", sectionId:"experience", expression:"curious", row:1 },
  { id:"experience-fullstack", sectionId:"experience", expression:"coding", row:2 },
  { id:"experience-education", sectionId:"experience", expression:"thinking", row:3 },
  { id:"about-rest", sectionId:"about-me", expression:"curious" },
  { id:"contact-final", sectionId:"contact", expression:"happy" },
  { id:"404", sectionId:"main-content", expression:"confused" },
] as const satisfies readonly {id:string;sectionId:string;expression:Expression;row?:number}[];
export type BitAnchorId = typeof bitAnchors[number]['id'] | `context:${string}`;
export type RegisteredBitAnchor = {
  id:BitAnchorId; sectionId:string; expression:Expression; element:HTMLElement;
  region:HTMLElement; bounds:Box; regionBounds:Box; enabled:boolean;
};
export const bitNavigation = { activationLine:.45, stabilityMs:150, cooldownMs:300, minimumVisibleRatio:.25, maximumTravelRatio:.7 } as const;

export function anchorPoint(bounds:Box,size:number):Point {
  // The minimum four-unit inset preserves the approved Selected Work placement.
  return {x:bounds.x+Math.max(4,(bounds.width-size)/2),y:bounds.y+Math.max(4,(bounds.height-size)/2)};
}
export function anchorDecision(anchors:Pick<RegisteredBitAnchor,'id'|'regionBounds'|'enabled'>[],height:number,header:number,previous:BitAnchorId|null):{id:BitAnchorId|null;ambiguous:boolean} {
  const line=header+(height-header)*bitNavigation.activationLine;
  const eligible=anchors.filter(a=>a.enabled&&a.regionBounds.y<height-16&&a.regionBounds.y+a.regionBounds.height>header+16);
  if(!eligible.length)return {id:null,ambiguous:false};
  const scored=eligible.map(a=>{
    const b=a.regionBounds,visible=Math.max(0,Math.min(height,b.y+b.height)-Math.max(header,b.y));
    const ratio=visible/Math.min(height-header,b.height);
    const distance=line<b.y?b.y-line:line>b.y+b.height?line-b.y-b.height:0;
    return {a,ratio,score:distance+Math.abs(b.y-line)*.015};
  }).filter(a=>a.ratio>=bitNavigation.minimumVisibleRatio);
  if(!scored.length)return {id:null,ambiguous:false};
  scored.sort((a,b)=>a.score-b.score);
  const old=scored.find(a=>a.a.id===previous);
  const best=scored[0],runnerUp=scored[1];
  // Side-by-side cards and nested regions can have the same vertical score
  // without suggesting opposite scroll destinations. Only a real vertical
  // transition is an uncertain between-anchor episode.
  const a=best.a.regionBounds,b=runnerUp?.a.regionBounds;
  const overlap=b?Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)):0;
  return {id:old&&old.score<=best.score+28?old.a.id:best.a.id,ambiguous:!!b&&runnerUp.score-best.score<=28&&overlap<Math.min(a.height,b.height)*.25};
}

export function chooseAnchor(anchors:Pick<RegisteredBitAnchor,'id'|'regionBounds'|'enabled'>[],height:number,header:number,previous:BitAnchorId|null){
  return anchorDecision(anchors,height,header,previous).id;
}

export class AnchorStability {
  active:BitAnchorId|null=null;
  private candidate:BitAnchorId|null=null;
  private since=0;
  private committed=-Infinity;
  get pending(){return this.candidate!==this.active;}
  nextWake(now:number){return Math.max(0,this.since+bitNavigation.stabilityMs-now,this.committed+bitNavigation.cooldownMs-now);}
  update(next:BitAnchorId|null,now:number,immediate=false) {
    if(next===this.active){this.candidate=next;this.since=now;return this.active;}
    if(next!==this.candidate){this.candidate=next;this.since=now;}
    if(immediate||(now-this.since>=bitNavigation.stabilityMs&&now-this.committed>=bitNavigation.cooldownMs)){
      this.active=next;this.committed=now;
    }
    return this.active;
  }
}
