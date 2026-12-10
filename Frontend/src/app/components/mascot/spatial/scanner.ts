import { overlaps, type Box } from '../bitMovement';
import { inflate } from './geometry';
export const box=(node:Element):Box=>{const r=node.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height};};
export type SpatialMap={hard:Box[];soft:Box[];restricted:Box[];viewport:Box;blocked:boolean;perch:Box[]};
export function scanSpatialMap():SpatialMap {
  const visual=window.visualViewport,edge=innerWidth<768?12:20;
  const style=getComputedStyle(document.documentElement),inset=(side:string)=>parseFloat(style.getPropertyValue(`--bit-safe-${side}`))||0;
  const header=document.querySelector('.nav-bar')?.getBoundingClientRect().bottom??81;
  const viewport={x:(visual?.offsetLeft??0)+edge,y:Math.max(header+edge,(visual?.offsetTop??0)+edge),width:(visual?.width??innerWidth)-2*edge,height:0};
  viewport.x+=inset('left');viewport.width-=inset('left')+inset('right');viewport.y=Math.max(viewport.y,inset('top')+edge);
  viewport.height=Math.max(0,Math.min(innerHeight,(visual?.offsetTop??0)+(visual?.height??innerHeight))-edge-inset('bottom')-viewport.y);
  const hard:Box[]=[],soft:Box[]=[],restricted:Box[]=[],perch:Box[]=[];
  const dense='[data-bit-obstacle="hard"],[data-bit-restricted],.project-card,.deck-stage,.site-header,.nav-bar,.mobile-nav,.scroll-rail,button,a,input,textarea,select,summary,img,video,iframe,canvas,[role="tooltip"],[role="dialog"],[role="menu"],dialog';
  const ignored='.bit-motion-viewport,[data-bit-ignore="true"],[data-bit-obstacle="soft"],.sr-only,[inert],[hidden]';
  const visible=(node:Element)=>!node.closest(ignored)&&node.checkVisibility({visibilityProperty:true,opacityProperty:!node.closest('.fluid-source')});
  for(const node of document.querySelectorAll(dense)){
    if(!visible(node)||(node.parentElement?.closest(dense)&&!node.matches('[role="tooltip"]')))continue;
    let b=box(node);
    // Tight line-height can paint text beyond a dense link/button's layout box.
    // Protect that overflow without expanding every child into a separate obstacle.
    if(node.matches('a,button,summary,[role="tooltip"]')&&node.textContent?.trim()){
      const range=document.createRange();range.selectNodeContents(node);const ink=range.getBoundingClientRect();
      if(ink.width&&ink.height){const x=Math.min(b.x,ink.left),y=Math.min(b.y,ink.top);b={x,y,width:Math.max(b.x+b.width,ink.right)-x,height:Math.max(b.y+b.height,ink.bottom)-y};}
    }
    if(!b.width||!b.height||!overlaps(viewport,b))continue;
    const obstacle=inflate(b,node.matches('.deck-stage')?24:4);
    (node.hasAttribute('data-bit-restricted')?restricted:hard).push(obstacle);
    if(node.closest('[data-bit-perch-surface]'))perch.push(obstacle);
  }
  // Text nodes avoid blocking the empty width of editorial heading wrappers.
  // Contact/footer are siblings of main in this layout; protect their ink too.
  const root=document.body;
  if(root){const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node:Node|null;
    while((node=walker.nextNode())){
      const parent=node.parentElement;if(!node.textContent?.trim()||!parent||parent.closest(`${dense},script,style,${ignored}`)||!visible(parent)||!overlaps(box(parent),viewport))continue;
      const range=document.createRange();range.selectNodeContents(node);
      for(const r of range.getClientRects())if(r.width&&r.height)hard.push(inflate({x:r.left,y:r.top,width:r.width,height:r.height},4));
    }
  }
  for(const node of document.querySelectorAll('[data-bit-obstacle="soft"]'))if(node.checkVisibility())soft.push(box(node));
  const blocked=!![...document.querySelectorAll('dialog[open],[role="dialog"],[role="menu"],.mobile-nav:not([hidden])')].find(n=>n.checkVisibility({visibilityProperty:true}));
  return {hard,soft,restricted,viewport,blocked,perch};
}
