// Rebuild the reference sheet directly from the production rig: node scripts/bit-reference.mjs
import { expressions, path, poseFor } from '../src/app/components/mascot/bitEngine.ts';
import { writeFileSync } from 'node:fs';
const cells=expressions.map((name,i)=>{
  const p=poseFor(name),x=(i%4)*180,y=Math.floor(i/4)*180;
  return `<g transform="translate(${x+20} ${y+4})"><g transform="translate(70 70) rotate(${p.tilt}) scale(${p.scale}) translate(-70 -70)"><rect x="20" y="20" width="100" height="100" rx="22" fill="#171717"/>${[p.left,p.right].map(e=>`<path d="${path(e.points)}" fill="none" stroke="#f2f1eb" stroke-width="${e.width}" stroke-linecap="round"/><path d="${path(e.extra)}" fill="none" stroke="#f2f1eb" stroke-width="6" stroke-linecap="round" opacity="${e.opacity}"/>`).join('')}</g><circle cx="120" cy="20" r="${7*p.dot}" fill="${p.error?'#dc2626':'#2345e8'}" opacity="${p.dim}"/><text x="70" y="160" text-anchor="middle" font-family="monospace" font-size="12" fill="#171717">${name}</text></g>`;
}).join('');
writeFileSync(new URL('../public/bit/expression-reference.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 720"><title>BIT — Original expression reference</title><rect width="720" height="720" fill="#f2f1eb"/>${cells}</svg>\n`);
