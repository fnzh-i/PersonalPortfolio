import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { quartCurve, fluidTypographyConfig as config } from './config';
import { mask } from './layers';
import { onThemeChange } from './runtime';
import './fluid.css';

type Props = HTMLAttributes<HTMLSpanElement> & { children: string; durationMs?: number; disabled?: boolean };
export default function FluidTextTransition({ children, durationMs = 800, disabled = false, ...attributes }: Props) {
  const root = useRef<HTMLSpanElement>(null), previous = useRef(children);
  useLayoutEffect(() => {
    const element = root.current!, source = element.querySelector<HTMLElement>('.fluid-source')!;
    const old = previous.current;
    previous.current = children;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    if (old === children || disabled || media.matches || !element.animate) return;
    const layer = document.createElement('span');
    layer.className = 'fluid-layer'; layer.ariaHidden = 'true'; layer.dataset.bitIgnore = 'true';
    const viewport = document.createElement('span');
    viewport.className = 'fluid-viewport'; viewport.style.inset = '-.18em';
    const outgoing = document.createElement('span'), incoming = document.createElement('span');
    for (const run of [outgoing, incoming]) Object.assign(run.style, { position: 'absolute', left: '.18em', top: '.18em', whiteSpace: 'normal' });
    outgoing.textContent = old; incoming.textContent = children;
    viewport.append(outgoing, incoming); layer.append(viewport); element.append(layer);
    // Reserve both runs before playback. Width stays bounded by the actual parent on mobile.
    const available = element.parentElement!.clientWidth;
    element.style.display = 'inline-block'; element.style.maxWidth = '100%';
    element.style.minWidth = `${Math.min(available, Math.max(element.getBoundingClientRect().width, outgoing.getBoundingClientRect().width, incoming.getBoundingClientRect().width))}px`;
    for (const run of [outgoing, incoming]) run.style.width = `${element.clientWidth}px`;
    element.style.minHeight = `${Math.max(source.getBoundingClientRect().height, outgoing.getBoundingClientRect().height, incoming.getBoundingClientRect().height)}px`;
    const height = source.getBoundingClientRect().height;
    mask(viewport, config.mask.topFade, config.mask.bottomFade);
    element.setAttribute('data-fluid-active', '');
    const options: KeyframeAnimationOptions = { duration: Math.max(1, durationMs), easing: quartCurve, fill: 'both' };
    const animations = [
      outgoing.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-height}px)`, opacity: 0 }], options),
      incoming.animate([{ transform: `translateY(${height}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], options),
      viewport.animate([{ '--fluid-top': '18%', '--fluid-bottom': '18%' }, { '--fluid-top': '0%', '--fluid-bottom': '0%' }], options),
    ];
    const finish = () => { element.removeAttribute('data-fluid-active'); animations.forEach(a => a.cancel()); layer.remove(); };
    void Promise.all(animations.map(a => a.finished)).then(finish).catch(() => {});
    const untheme = onThemeChange(finish);
    const reduce = () => { if (media.matches) finish(); };
    media.addEventListener('change', reduce); window.addEventListener('resize', finish);
    return () => { untheme(); finish(); media.removeEventListener('change', reduce); window.removeEventListener('resize', finish); };
  }, [children, durationMs, disabled]);
  return <span {...attributes} ref={root} className={`fluid-root ${attributes.className ?? ''}`}><span className="fluid-source">{children}</span></span>;
}
