import type { Expression } from '../../components/mascot/bitEngine.ts';
import type { Trigger } from './events.ts';
import { config, rarityWeights } from './config.ts';
export type Rarity=keyof typeof rarityWeights;
export type Dialogue={id:string;trigger:Trigger;text:string;rarity:Rarity;expression:Expression;durationMs:number;priority:number};
const content:Record<Trigger,{expression:Expression;lines:string[]}>={
  music:{expression:'listening',lines:['Currently vibing. Please do not disturb.','Executing dance.exe.','Professionally engineered. Questionably choreographed.','No headphones. Just vibes.','I would dance harder, but I have no legs.']},
  click:{expression:'focused',lines:["I'm a bit, not a button.",'Personal space is a feature, you know.',"That's enough input for today.",'I can feel your enthusiasm. Unfortunately.','Please stop running the same test.',"Clicking harder won't improve performance.",'Your persistence has been documented.']},
  hover:{expression:'curious',lines:['Yes, I work here.','Hello, fellow process.',"I'm the unpaid intern.","I'm mostly SVG and ambition.",'Four vector elements. Infinite responsibilities.','Curiosity detected.',"No, I'm not a chatbot."]},
  idle:{expression:'sleepy',lines:['Still compiling your thoughts?','Awaiting human input...',"I'll just be here. Existing.",'The cursor has gone suspiciously quiet.','Entering low-power mode.',"Take your time. I'm not billing by the hour."]},
  scroll:{expression:'surprised',lines:["Bro. It's a portfolio, not a speedrun.",'Are we benchmarking the scroll performance?','Some of us have short legs. Metaphorically.',"I haven't rendered my thoughts yet.","That's one way to navigate.",'Loading your attention span...']},
  upward:{expression:'thinking',lines:['Forgot something?','Returning to a previous commit?','Revisiting the documentation?']},
  theme:{expression:'confused',lines:['Pick a side. Literally.',"I'm experiencing an identity crisis.",'Light. Dark. Light. Dark. Fascinating.','My color tokens need a moment.','This is not a stress test.','The theme provider is questioning its existence.']},
  footer:{expression:'proud',lines:["You made it. I'd hire you.","You've reached the end of the source file.",'Congratulations. No more scrolling required.','End of document. Beginning of possibilities.','Still here? I appreciate the commitment.','You actually read everything. Allegedly.']},
  offline:{expression:'confused',lines:['Well, there goes the cloud.','Cloud unavailable. Local vibes only.','The internet has left the meeting.','Network dependency failed successfully.',"At least I'm rendered locally."]},
  online:{expression:'happy',lines:['Connection restored. The cloud has returned.','Network dependency restored.']},
  project:{expression:'proud',lines:['He actually shipped this one.','Not just another tutorial project.','Built. Shipped. Still working.','Production deployment survived.','Yes, this one exists outside localhost.','A real product. Revolutionary concept.']},
  // One restrained reaction for the macOS notch app. Same cooldowns and rarity as every trigger.
  notchako:{expression:'wink',lines:['Finally, another rounded rectangle.','The notch has officially been employed.','Professionally engineered. Effortlessly unbothered.',"We're both very good at being unnecessarily expressive."]},
  selection:{expression:'focused',lines:['Taking notes? Good strategy.','Copying the good parts, I see.']},
  midnight:{expression:'sleepy',lines:['Neither of us should be awake.','The sleep scheduler appears to be broken.','Production hours are getting questionable.']},
  shake:{expression:'confused',lines:['My coordinate system has concerns.','Motion sickness is now a dependency.','Please stop benchmarking my physics.','I think my transform matrix is upside down.']},
  konami:{expression:'excited',lines:['You found the legacy rendering engine.','Backwards compatibility has its rewards.']},
  hire:{expression:'happy',lines:['Excellent decision. I approve this merge.','Human collaboration initialized.','Finally. A dependency worth installing.',"I'll leave the negotiations to the developer."]},
  copy:{expression:'wink',lines:['The first move is yours.','Human connection: copied, not transmitted.']},
  terminal:{expression:'coding',lines:["Congratulations. You're one of us now.","Still no root access."]},
  'not-found':{expression:'confused',lines:['Well. This is awkward.','I checked the route. It does not exist.',"This wasn't in the documentation.",'Somebody forgot to push the page.','Have you tried turning the URL off and on again?']},
};
const rare=["I've been trying to reach you about your code's extended warranty.",'Somewhere in this repository, there is a comment explaining why I exist.',"Try pressing the backtick key. You didn't hear that from me."];
const legendary=['I have achieved consciousness. Unfortunately, my state is managed by React.','I would like to request a performance review. And possibly a raise.','Between you and me, I know where all the TODO comments are.','Existential crisis postponed due to insufficient browser memory.'];
export const dialogueRegistry:Dialogue[]=Object.entries(content).flatMap(([trigger,{expression,lines}])=>[
  ...lines.map((text,i)=>({id:`${trigger}-${i}`,trigger:trigger as Trigger,text,rarity:(i===lines.length-1&&i>0?'uncommon':'common') as Rarity,expression,durationMs:Math.min(6000,3000+text.length*25),priority:trigger==='offline'?80:40})),
  ...rare.map((text,i)=>({id:`rare-${i}`,trigger:trigger as Trigger,text,rarity:'rare' as const,expression,durationMs:6000,priority:40})),
  ...legendary.map((text,i)=>({id:`legendary-${i}`,trigger:trigger as Trigger,text,rarity:'legendary' as const,expression,durationMs:6000,priority:40})),
]);
/** Project-specific dialogue, falling back to the shared shipped-product lines. */
export const projectTrigger=(id:string):Trigger=>id==='notchako'?'notchako':'project';
export function chooseRarity(random=Math.random):Rarity{const n=random();return n<.65?'common':n<.9?'uncommon':n<.99?'rare':'legendary';}
export class DialogueController {
  last=-Infinity;triggers=new Map<Trigger,number>();seen=new Set<string>();
  choose(trigger:Trigger,now:number,options:{force?:boolean;rarity?:Rarity}={},random=Math.random):Dialogue|null{
    if(!options.force&&(now-this.last<config.dialogue.globalCooldownMs||now-(this.triggers.get(trigger)??-Infinity)<config.dialogue.triggerCooldownMs))return null;
    if(!options.force&&random()>(trigger==='hover'?config.dialogue.hoverProbability:config.dialogue.contextProbability))return null;
    const rarity=options.rarity??chooseRarity(random);
    const pool=dialogueRegistry.filter(d=>d.trigger===trigger&&d.rarity===rarity&&!this.seen.has(d.id));
    if(!pool.length)return null; // Never inflate legendary odds by falling through.
    const line=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
    this.last=now;this.triggers.set(trigger,now);this.seen.add(line.id);return line;
  }
}
