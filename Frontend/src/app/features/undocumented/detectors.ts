export const konami=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
export class KonamiDetector {
  index=0;last=0;
  key(key:string,now:number){if(now-this.last>5000)this.index=0;this.last=now;const normalized=key.length===1?key.toLowerCase():key;this.index=normalized===konami[this.index]?this.index+1:normalized===konami[0]?1:0;if(this.index===konami.length){this.index=0;return true;}return false;}
}
export class BurstDetector {
  times:number[]=[];
  count:number;windowMs:number;
  constructor(count:number,windowMs:number){this.count=count;this.windowMs=windowMs;}
  add(now:number){this.times=this.times.filter(t=>now-t<this.windowMs);this.times.push(now);if(this.times.length>=this.count){this.times=[];return true;}return false;}
}
export class ShakeDetector {
  lastX=0;direction=0;reversals=0;distance=0;started=0;
  start(x:number,now:number){this.lastX=x;this.direction=0;this.reversals=0;this.distance=0;this.started=now;}
  move(x:number,now:number){if(now-this.started>1800)return false;const dx=x-this.lastX;if(Math.abs(dx)<10)return false;const direction=Math.sign(dx);this.distance+=Math.abs(dx);if(this.direction&&direction!==this.direction)this.reversals++;this.direction=direction;this.lastX=x;return this.reversals>=4&&this.distance>=100;}
}
