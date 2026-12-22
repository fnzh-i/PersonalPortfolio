import { PROJECTS_DATA } from '../../components/data/projectsData.ts';
import { capabilities } from '../../components/data/capabilities.ts';
import { CONTACT_EMAIL } from '../../config/site.ts';
import { achievements, achievementStore } from './achievements.ts';
import { releaseNotes } from './releaseNotes.ts';
import { TAGLINE } from './config.ts';
export type CommandResult={text:string;action?:'clear'|'exit'|'changelog'|'achievements'|'hire'|'bit'|'sleep'|'wake'|'dance'|'retro'|'normal';route?:string;theme?:'light'|'dark'|'system';secret?:string;id:string};
export const publicCommands:Record<string,string>={help:'Available commands',whoami:'Your simulated identity',about:'Meet the engineer',skills:'Engineering capabilities',projects:'Featured projects',hire:'Contact action',coffee:'Check coffee dependency',sudo:'Try your luck',bugs:'Undocumented features',bit:'Meet BIT',ls:'Simulated directories',pwd:'Simulated working directory',ping:'Simulated response',hello:'Greet BIT',clear:'Clear output',exit:'Return to reality',achievements:'Local discoveries',changelog:'Fictional BIT release notes',theme:'light / dark / system / retro / reset',open:'Allowlisted portfolio destinations',secrets:'A subtle hint',version:'Fictional shell version',preferences:'dialogue / notifications / animations / guide on|off'};
export const secretCommands:Record<string,string>={'rm -rf /':'Absolutely not.','git status':'Current branch: questionable-decisions.','git blame':"Let's not make this personal.",'npm install motivation':'Dependency resolution failed.','make me a sandwich':'Permission denied.','sudo make me a sandwich':'Still permission denied.','touch grass':'Recommended.','404':'You deliberately requested an exception.','42':'Finally, someone asking the important questions.','hire me':'Plot twist.','bit --version':'BIT v1.4.0. Existential stability: experimental.','bit sleep':'Low-power mode, temporarily.','bit wake':'Welcome back, fellow process.','bit dance':'Restrained celebration initialized.','legacy':'Legacy rendering engine unlocked.'};
export const destinations:Record<string,string>={about:'/about',skills:'/skills',projects:'/projects',contact:'/#contact',github:'https://github.com/fnzh-i',...Object.fromEntries(PROJECTS_DATA.map(p=>[p.id,`/projects/${p.id}`]))};
let unknown=0;
const unknownMessages=['Command not found.\nHave you tried Stack Overflow?','Unexpected input.\nBIT is concerned.','That command exists in another universe.'];
export function executeCommand(input:string):CommandResult {
  const normalized=input.trim().replace(/\s+/g,' ').toLowerCase().slice(0,500);
  const [name,...args]=normalized.split(' ');
  const result=(text:string,extra:Partial<CommandResult>={}):CommandResult=>({text,id:Object.hasOwn(publicCommands,name)?name:'unknown',...extra});
  if(Object.hasOwn(secretCommands,normalized)){
    const action=normalized==='bit --version'?'changelog':normalized==='bit sleep'?'sleep':normalized==='bit wake'?'wake':normalized==='bit dance'?'dance':normalized==='legacy'?'retro':undefined;
    return result(secretCommands[normalized],{id:normalized,secret:normalized,action});
  }
  switch(name){
    case 'help':return result(Object.entries(publicCommands).map(([command,description])=>`${command.padEnd(14)} ${description}`).join('\n'));
    case 'whoami':return result('A curious visitor with excellent taste in websites.');
    case 'about':return result('Evert Matthew Matias\nFull Stack Software Engineer\n\nBuilding things. Occasionally sleeping.');
    case 'skills':return result(capabilities.map(c=>`${c.title}: ${c.tools.join(', ')}`).join('\n')+'\n\nAlso proficient in reading error messages.');
    case 'projects':return result(PROJECTS_DATA.filter(p=>p.featured).map((p,i)=>`${String(i+1).padStart(2,'0')} / ${p.title} — ${p.status}`).join('\n')+'\n\nEach project has its own release status.');
    case 'hire':return result(`Initializing collaboration...\n\nConnection established.\n\nContact: ${CONTACT_EMAIL}\n\nSTATUS: READY FOR HUMAN INTERACTION`,{action:'hire'});
    case 'coffee':return result('Error: Coffee dependency not found.\n\nDeveloper performance may be degraded.');
    case 'sudo':return result('Permission denied.\n\nNice try, though.');
    case 'bugs':return result('There are no bugs.\nOnly undocumented features.\n\n...just kidding.');
    case 'bit':return result('BIT: I am not an AI.\n\nI am four SVG elements with ambition.',{action:'bit'});
    case 'ls':return result('about/\nprojects/\nskills/\ncontact/\nachievements/\nquestionable-decisions/');
    case 'pwd':return result('/home/visitor/fnsh');
    case 'ping':return result('PONG.\n\nStill alive.');
    case 'hello':return result('BIT: Hello, human.',{action:'bit'});
    case 'clear':return result('',{action:'clear'});
    case 'exit':return result('Returning to reality...',{action:'exit'});
    case 'achievements':return result('Local discoveries. No leaderboard required.',{action:'achievements'});
    case 'changelog':return result('BIT Release Notes — fictional character changelog\n'+TAGLINE+'\n\n'+releaseNotes.map(r=>`${r.version} — ${r.title}\n${r.notes.join('\n')}`).join('\n\n'),{action:'changelog'});
    case 'version':return result('FN.SH Shell v1.0.0\nBIT Character System v1.4.0 (fictional)\n\nConsciousness: Not implemented.');
    case 'secrets':return result('Some features are intentionally undocumented.\nTry being a little more curious.\nOlder interfaces sometimes respond to “legacy”.');
    case 'theme':{
      const value=args[0];
      if(value==='retro')return achievementStore.state.retro?result('Legacy rendering engine active.',{action:'retro'}):result('Retro theme locked. Ask for secrets.');
      if(['light','dark','system','reset'].includes(value))return result(`Appearance: ${value}`,{theme:value==='reset'?'system':value as 'light'|'dark'|'system',action:'normal'});
      return result('Usage: theme light | dark | system | retro | reset');
    }
    case 'open':{
      if(args.length===1&&Object.hasOwn(destinations,args[0]))return result(`Opening ${args[0]}...`,{route:destinations[args[0]]});
      if(args[0]==='/experiments')return result('Experimental project unavailable. No approved public build.');
      return result('Nothing found. Even grep gave up.\nUse open about | skills | projects | contact | github | a project ID.');
    }
    case 'preferences':{
      const [key,value]=args;
      if(['dialogue','notifications','animations','guide'].includes(key)&&['on','off'].includes(value)){
        achievementStore.preference(key as 'dialogue'|'notifications'|'animations'|'guide',value==='on');return result(`${key}: ${value}`);
      }
      return result('Usage: preferences dialogue | notifications | animations | guide on | off');
    }
    default:return result(unknownMessages[unknown++%unknownMessages.length]);
  }
}
export function achievementText(){return achievements.map(a=>`${achievementStore.state.unlocked[a.id]?'[✓]':'[ ]'} ${a.hidden&&!achievementStore.state.unlocked[a.id]?'Undiscovered':a.title}${achievementStore.state.unlocked[a.id]?' — '+a.description:''}`).join('\n');}
