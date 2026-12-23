export const guideTiming={dwellMs:850,betweenMs:10000,retryMs:1000} as const;
export class GuideSession {
  private shown=new Set<string>();
  private last=-Infinity;
  key(path:string,id:string){return id==='contact'||id==='footer'?id:path+'::'+id;}
  eligible(path:string,id:string,now:number){return !this.shown.has(this.key(path,id))&&now-this.last>=guideTiming.betweenMs;}
  record(path:string,id:string,now:number){this.shown.add(this.key(path,id));this.last=now;}
  delay(now:number){return Math.max(0,guideTiming.betweenMs-(now-this.last));}
}
