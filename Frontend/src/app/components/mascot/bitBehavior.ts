/** Device-independent scroll intent; deterministic, monotonic, bounded samples. */
export const bitBehaviorConfig = { enter:1.8, exit:.35, dwellMs:120, distance:.5, settleMs:250, wheelWindowMs:1000, warningCooldownMs:20000, hesitationCooldownMs:30000 } as const;
export type ScrollState = { fast:boolean; settled:boolean; direction:number };
export class ScrollIntent {
  private lastY=0;
  private lastAt=0;
  private velocity=0;
  private distance=0;
  private since:number|null=null;
  private fast=false;
  private direction=0;
  reset(y:number,now:number):ScrollState {
    this.lastY=y;this.lastAt=now;this.velocity=0;this.distance=0;this.since=null;this.fast=false;this.direction=0;
    return {fast:false,settled:true,direction:0};
  }
  sample(y:number,now:number,height:number,genuine:boolean):ScrollState {
    const elapsed=now-this.lastAt, delta=y-this.lastY;
    this.lastAt=now;this.lastY=y;
    if(!genuine||elapsed<0||elapsed>300||!Number.isFinite(y)||height<=0) {
      this.reset(y,now);return {fast:false,settled:false,direction:0};
    }
    if(Math.abs(delta)<.5)return {fast:this.fast,settled:false,direction:this.direction};
    const dt=Math.max(8,elapsed),vh=Math.abs(delta)/height;
    const instantaneous=vh*1000/dt;
    this.direction=Math.sign(delta);
    this.velocity+=(instantaneous-this.velocity)*(1-Math.exp(-dt/90));
    if(this.velocity>=bitBehaviorConfig.enter){
      this.since??=now;
      this.distance+=vh;
    } else if(this.velocity<bitBehaviorConfig.exit){
      this.since=null;this.distance=0;this.fast=false;
    }
    if(vh>=.85&&instantaneous>=bitBehaviorConfig.enter || this.since!==null&&now-this.since>=bitBehaviorConfig.dwellMs&&this.distance>=bitBehaviorConfig.distance) this.fast=true;
    return {fast:this.fast,settled:false,direction:this.direction};
  }
  settle(y:number,now:number):ScrollState {return this.reset(y,now);}
}

/** Tracks a single current episode and cooldown without retaining input history. */
export class EpisodeGate {
  private last=-Infinity;
  private active=false;
  begin(now:number,cooldown:number){
    if(this.active)return false;
    this.active=true;
    if(now-this.last<cooldown)return false;
    this.last=now;return true;
  }
  end(){this.active=false;}
}
