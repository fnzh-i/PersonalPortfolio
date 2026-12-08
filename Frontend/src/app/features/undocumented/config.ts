export const TAGLINE = 'Professionally engineered. Questionably documented.';
export const config = {
  dialogue: {enabled:true,globalCooldownMs:20000,triggerCooldownMs:60000,idleMs:90000,hoverProbability:.15,contextProbability:.3,recentSize:10},
  terminal: {enabled:true,maxHistory:50,maxOutput:300},
  achievements: {enabled:true,storageKey:'fnsh-achievements-v1'},
  easterEggs: {enabled:true,hiddenProject:false},
  contact: {available:true,label:'Initialize collaboration()'},
} as const;
export const rarityWeights = {common:.65,uncommon:.25,rare:.09,legendary:.01} as const;
export const easterEggs = [
  {id:'konami',trigger:'↑ ↑ ↓ ↓ ← → ← → B A, or legacy command',cooldownMs:60000,repeatable:false},
  {id:'shake',trigger:'Four deliberate pointer reversals on BIT',cooldownMs:60000,repeatable:true},
  {id:'theme',trigger:'Four manual appearance changes in six seconds',cooldownMs:60000,repeatable:true},
  {id:'selection',trigger:'Noneditable text range selected; text never read',cooldownMs:60000,repeatable:true},
  {id:'midnight',trigger:'Browser local hour 00–03, once per session',cooldownMs:Infinity,repeatable:false},
  {id:'upward',trigger:'Three substantial upward runs in twelve seconds',cooldownMs:60000,repeatable:true},
  {id:'experimental-project',trigger:'open /experiments (disabled pending public content)',cooldownMs:Infinity,repeatable:false},
] as const;
