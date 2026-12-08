import { TAGLINE } from './config';
const consoleKey=Symbol.for('fnsh.console.welcomed');
export function printConsoleGreeting(){
  const scope=globalThis as typeof globalThis&{[consoleKey]?:boolean};if(scope[consoleKey])return;scope[consoleKey]=true;
  const lines=['FN.SH','',"Oh, you're one of those people.",'','Looking for bugs or job openings?','',"Either way, let's talk.",'fanshi.dev@gmail.com'];
  const width=38;
  console.info('%c╔'+'═'.repeat(width)+'╗\n'+lines.map(line=>'║ '+line.padEnd(width-2)+' ║').join('\n')+'\n╚'+'═'.repeat(width)+'╝\n'+TAGLINE,'font-family:monospace;color:#647de8');
}
