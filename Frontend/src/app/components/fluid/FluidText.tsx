import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { fluidTypographyConfig as config, quartCurve, type FluidOptions } from './config';
import { createLayer, mask } from './layers';
import { whenVisible, onThemeChange } from './runtime';
import './fluid.css';
type TextTag = 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'div';
export type FluidTextProps = HTMLAttributes<HTMLElement> & FluidOptions & { as?: TextTag; children: ReactNode; containLines?: boolean };
export default function FluidText({ as = 'span', mode = 'block', trigger = 'viewport', durationMs,
  delayMs = config.initialDelayMs, staggerMs, offsetPercent = config.text.offsetPercent,
  fadeTop = config.mask.topFade, fadeBottom = config.mask.bottomFade,
  once = true, disabled = false, play = true, containLines = false, children, className = '', ...attributes }: FluidTextProps) {
  const root = useRef<HTMLHeadingElement & HTMLParagraphElement & HTMLDivElement>(null), completed = useRef(false);
  useLayoutEffect(() => {
    const element = root.current!, source = element.querySelector<HTMLElement>(':scope > .fluid-source')!;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    if (disabled || preference.matches || !element.animate || (once && completed.current && trigger !== 'change')) return;
    if (trigger === 'manual' && !play) return;
    let disposed = false, layer: HTMLElement | undefined;
    let width = 0, height = 0;
    const animations: Animation[] = [];
    const finish = () => { clearTimeout(fallback); element.removeAttribute('data-fluid-active'); element.removeAttribute('data-fluid-pending'); element.dataset.fluidState = 'settled'; animations.forEach(a => a.cancel()); layer?.remove(); layer = undefined; };
    const start = () => {
      if (disposed) return;
      try {
        ({ width, height } = element.getBoundingClientRect());
        const safeMode = mode === 'character' && /(?:ff|fi|fl|[\u0600-\u08ff\u0900-\u0dff])/u.test(source.textContent ?? '') ? 'word' : mode;
        const result = createLayer(element, source, safeMode); layer = result.layer;
        if (!result.pieces.length) { finish(); return; }
        element.setAttribute('data-fluid-active', ''); element.dataset.fluidState = 'playing';
        const duration = Math.max(1, durationMs ?? (as.startsWith('h') ? config.text.headingDurationMs : config.text.durationMs));
        const stagger = staggerMs ?? ({character:config.text.characterStaggerMs,word:config.text.wordStaggerMs,line:config.text.lineStaggerMs,block:0}[mode]);
        const count = Math.max(...result.pieces.map(p => p.group));
        const step = count ? Math.min(Math.max(0, stagger), config.text.maxStaggerMs / count) : 0;
        for (const piece of result.pieces) {
          if (containLines && mode === 'line') {
            // Tight display leading has a larger font Range than the painted uppercase ink.
            // Bound each reel to its original line box so it cannot enter the next text row.
            const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
            const top = parseFloat(piece.viewport.style.top);
            const nextTop = piece.group * lineHeight;
            piece.ink.style.top = `${parseFloat(piece.ink.style.top) + top - nextTop}px`;
            piece.viewport.style.top = `${nextTop}px`;
            piece.height = lineHeight; piece.viewport.style.height = `${lineHeight}px`;
          }
          const options: KeyframeAnimationOptions = { duration, delay: Math.max(0, delayMs) + piece.group * step, easing: quartCurve, fill: 'both' };
          mask(piece.viewport, fadeTop, fadeBottom);
          animations.push(piece.ink.animate([{ transform:`translateY(${piece.height * offsetPercent / 100}px)`,opacity:0 },{ transform:'translateY(0)',opacity:1 }],options));
          animations.push(piece.viewport.animate([{ '--fluid-top':`${fadeTop*100}%`,'--fluid-bottom':`${fadeBottom*100}%` },{ '--fluid-top':'0%','--fluid-bottom':'0%' }],options));
        }
        void Promise.all(animations.map(a => a.finished)).then(() => { if (!disposed) { completed.current = true; finish(); } }).catch(() => {});
      } catch { finish(); }
    };
    const stop = () => { completed.current = true; finish(); };
    let fallback = 0;
    const requestStart = () => { fallback = window.setTimeout(stop, 4000); element.setAttribute('data-fluid-pending', ''); void document.fonts.ready.then(() => { if (!disposed && !preference.matches && element.hasAttribute('data-fluid-pending')) start(); }); };
    const unobserve = trigger === 'viewport' ? whenVisible(element, requestStart) : (requestStart(), () => {});
    const untheme = onThemeChange(() => { if (layer) stop(); });
    const reduce = () => { if (preference.matches) { unobserve(); stop(); } };
    const resize = new ResizeObserver(() => { const rect = element.getBoundingClientRect(); if (layer && (Math.abs(rect.width-width)>.5 || Math.abs(rect.height-height)>.5)) { unobserve(); stop(); } });
    resize.observe(element); preference.addEventListener('change', reduce); const fontChanged = () => { if (layer) stop(); }; document.fonts.addEventListener('loadingdone', fontChanged);
    return () => { disposed = true; clearTimeout(fallback); unobserve(); untheme(); resize.disconnect(); preference.removeEventListener('change', reduce); document.fonts.removeEventListener('loadingdone', fontChanged); finish(); };
  }, [as, mode, trigger, durationMs, delayMs, staggerMs, offsetPercent, fadeTop, fadeBottom, once, disabled, play, containLines, children]);
  const Tag = as;
  return <Tag {...attributes} ref={root} className={`fluid-root ${className}`}><span className="fluid-source">{children}</span></Tag>;
}
