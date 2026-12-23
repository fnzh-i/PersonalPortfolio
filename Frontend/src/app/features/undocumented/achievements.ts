import { config } from './config.ts';
import { PROJECTS_DATA } from '../../components/data/projectsData.ts';
export const achievements = [
  {id:'hello-world',title:'Hello, World!',description:'Discover the hidden terminal.',icon:'⌘',hidden:false},
  {id:'personal-space',title:'Personal Space',description:'Annoy BIT by clicking him five times.',icon:'↔',hidden:false},
  {id:'dark-side',title:'Dark Side',description:'Switch to dark mode.',icon:'◐',hidden:false},
  {id:'shipped-happens',title:'Project Explorer',description:'Explore all featured case studies.',icon:'↗',hidden:false},
  {id:'read-everything',title:'You Actually Read Everything',description:'Reach the bottom of the portfolio.',icon:'↓',hidden:false},
  {id:'source-curious',title:'Source Curious',description:'Visit the GitHub profile.',icon:'⌥',hidden:false},
  {id:'no-mouse-needed',title:'No Mouse Needed',description:'Discover a hidden keyboard shortcut.',icon:'⌨',hidden:true},
  {id:'professional-overthinker',title:'Professional Overthinker',description:'Find a secret Easter egg.',icon:'✧',hidden:true},
] as const;
export type AchievementId = typeof achievements[number]['id'];
export type Progress = {version:1;unlocked:Partial<Record<AchievementId,{unlockedAt:number}>>;exploredProjects:string[];discoveredSecrets:string[];preferences:{dialogue:boolean;notifications:boolean;animations:boolean;guide:boolean};retro:boolean};
export const emptyProgress = ():Progress => ({version:1,unlocked:{},exploredProjects:[],discoveredSecrets:[],preferences:{dialogue:true,notifications:true,animations:true,guide:true},retro:false});
// The existing achievement ID is preserved; progress follows the live featured deck.
export const productIds = PROJECTS_DATA.filter(project=>project.featured).map(project=>project.id);
const secretIds = ['konami','shake','legacy','rm -rf /','git status','git blame','npm install motivation','make me a sandwich','sudo make me a sandwich','touch grass','404','42','hire me','bit --version','bit sleep','bit wake','bit dance'];
export function parseProgress(raw:string|null):Progress {
  const result=emptyProgress();
  try {
    const data=JSON.parse(raw??'null');
    if(!data || data.version!==1)return result;
    for(const {id} of achievements){const at=data.unlocked?.[id]?.unlockedAt;if(typeof at==='number'&&Number.isFinite(at)&&at>0)result.unlocked[id]={unlockedAt:at};}
    result.exploredProjects=PROJECTS_DATA.map(project=>project.id).filter(id=>Array.isArray(data.exploredProjects)&&data.exploredProjects.includes(id));
    result.discoveredSecrets=secretIds.filter(id=>Array.isArray(data.discoveredSecrets)&&data.discoveredSecrets.includes(id));
    for(const key of ['dialogue','notifications','animations','guide'] as const)if(typeof data.preferences?.[key]==='boolean')result.preferences[key]=data.preferences[key];
    result.retro=data.retro===true && result.discoveredSecrets.some(id=>id==='konami'||id==='legacy');
  }catch{/* Corrupt or inaccessible storage never blocks rendering. */}
  return result;
}
export class AchievementStore {
  state=emptyProgress();
  listeners=new Set<()=>void>();
  notifications:AchievementId[]=[];
  initialized=false;
  hasVisitedTerminal=false;
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn);};};
  snapshot=()=>this.state;
  init(){if(this.initialized)return;this.initialized=true;try{this.state=parseProgress(localStorage.getItem(config.achievements.storageKey));}catch{/* Memory fallback. */}this.hasVisitedTerminal=!!this.state.unlocked['hello-world'];this.notify();}
  notify(){for(const fn of this.listeners)fn();}
  save(){try{localStorage.setItem(config.achievements.storageKey,JSON.stringify(this.state));}catch{/* Memory fallback, including quota failures. */}this.notify();}
  unlock(id:AchievementId){if(!config.achievements.enabled||this.state.unlocked[id])return false;this.state={...this.state,unlocked:{...this.state.unlocked,[id]:{unlockedAt:Date.now()}}};if(this.state.preferences.notifications)this.notifications=[...this.notifications,id].slice(-8);this.save();return true;}
  project(id:string){if(!productIds.includes(id)||this.state.exploredProjects.includes(id))return;this.state={...this.state,exploredProjects:[...this.state.exploredProjects,id]};this.save();if(productIds.every(p=>this.state.exploredProjects.includes(p)))this.unlock('shipped-happens');}
  secret(id:string){if(!secretIds.includes(id))return;if(!this.state.discoveredSecrets.includes(id)){this.state={...this.state,discoveredSecrets:[...this.state.discoveredSecrets,id],retro:this.state.retro||id==='konami'||id==='legacy'};this.save();}this.unlock('professional-overthinker');}
  preference(key:keyof Progress['preferences'],value:boolean){this.state={...this.state,preferences:{...this.state.preferences,[key]:value}};if(key==='notifications'&&!value)this.notifications=[];this.save();}
  reset(){this.state=emptyProgress();this.notifications=[];this.save();}
  sync(raw:string|null){this.state=parseProgress(raw);this.notifications=[];this.notify();}
}
export const achievementStore=new AchievementStore();
