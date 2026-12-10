import { fluidTypographyConfig as config } from './config';

// One viewport observer and one clock for all numerical reels. No React frame state.
const entrants = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;
export function whenVisible(element: Element, callback: () => void) {
  if (!('IntersectionObserver' in window)) { callback(); return () => {}; }
  observer ??= new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      const enter = entrants.get(entry.target);
      entrants.delete(entry.target); observer!.unobserve(entry.target); enter?.();
    }
  }, { threshold: config.viewport.threshold });
  entrants.set(element, callback); observer.observe(element);
  return () => { entrants.delete(element); observer?.unobserve(element); };
}
const jobs = new Set<(now: number) => boolean>();
let frame = 0;
function tick(now: number) {
  frame = 0;
  for (const job of jobs) if (!job(now)) jobs.delete(job);
  if (jobs.size) frame = requestAnimationFrame(tick);
}
export function schedule(job: (now: number) => boolean) {
  jobs.add(job); if (!frame) frame = requestAnimationFrame(tick);
  return () => { jobs.delete(job); if (!jobs.size) { cancelAnimationFrame(frame); frame = 0; } };
}

const themeListeners = new Set<() => void>();
let themeObserver: MutationObserver | undefined;
export function onThemeChange(settle: () => void) {
  themeListeners.add(settle);
  if (!themeObserver) {
    let theme = document.documentElement.dataset.theme;
    themeObserver = new MutationObserver(() => {
      const next = document.documentElement.dataset.theme;
      if (next === theme) return;
      theme = next;
      for (const listener of themeListeners) listener();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  return () => { themeListeners.delete(settle); if (!themeListeners.size) { themeObserver?.disconnect(); themeObserver = undefined; } };
}
