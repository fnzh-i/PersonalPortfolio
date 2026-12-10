import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { digitPosition, easeOutQuart, fluidTypographyConfig as config, formatFluidNumber, type FluidOptions } from './config';
import { createLayer, mask } from './layers';
import { schedule, whenVisible, onThemeChange } from './runtime';
import './fluid.css';
export interface FluidNumberProps extends HTMLAttributes<HTMLSpanElement>, Omit<FluidOptions, 'mode' | 'once' | 'offsetPercent' | 'staggerMs'> {
  value: number; decimals?: number; prefix?: string; suffix?: string; locale?: string;
}
export default function FluidNumber({ value, decimals = 0, prefix = '', suffix = '', locale,
  durationMs, delayMs = 0, trigger = 'viewport', disabled = false, play = true,
  fadeTop = config.mask.topFade, fadeBottom = config.mask.bottomFade, className = '', ...attributes }: FluidNumberProps) {
  const root = useRef<HTMLSpanElement>(null), current = useRef(0), reservedWidth = useRef(0);
  const precision = Math.max(0, Math.min(8, Math.trunc(decimals)));
  const formatted = Number.isFinite(value) ? `${prefix}${formatFluidNumber(value, precision, locale)}${suffix}` : 'Unavailable';
  useLayoutEffect(() => {
    const element = root.current!, source = element.querySelector<HTMLElement>('.fluid-source')!;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    // Non-Latin numeral systems retain their exact native text without ASCII reels.
    if (!Number.isFinite(value) || disabled || preference.matches || new Intl.NumberFormat(locale).resolvedOptions().numberingSystem !== 'latn') { current.current = value; return; }
    if (trigger === 'manual' && !play) return;
    let layer: HTMLElement | undefined, cancel = () => {}, disposed = false;
    const finish = () => { cancel(); element.removeAttribute('data-fluid-active'); element.dataset.fluidState = 'settled'; layer?.remove(); layer = undefined; };
    const start = () => {
      if (disposed || current.current === value) return;
      try {
        const from = Number.isFinite(current.current) ? current.current : 0;
        const target = createLayer(element, source, 'character');
        const numeric = (piece: typeof target.pieces[number], text: string) => piece.start >= prefix.length && piece.start < text.length - suffix.length;
        const targetDigits = target.pieces.filter(p => numeric(p, formatted) && /[0-9]/.test(p.char)).reverse();
        const destinations = targetDigits.map(p => parseFloat(p.viewport.style.left));
        target.layer.remove();
        const largest = Math.max(Math.abs(from), Math.abs(value));
        const templateValue = from < 0 || value < 0 ? -largest : largest;
        const templateText = `${prefix}${formatFluidNumber(templateValue, precision, locale)}${suffix}`;
        const template = document.createElement('span');
        template.textContent = templateText; template.ariaHidden = 'true'; template.dataset.bitIgnore = 'true';
        Object.assign(template.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'pre', opacity: '0' });
        element.append(template);
        const templateRange = document.createRange(); templateRange.selectNodeContents(template);
        template.style.top = `${source.getBoundingClientRect().top - templateRange.getBoundingClientRect().top}px`;
        reservedWidth.current = Math.max(reservedWidth.current, source.getBoundingClientRect().width, template.getBoundingClientRect().width);
        // Only live updates that need additional columns reserve extra space. Initial layout stays native.
        if (Math.abs(from) > Math.abs(value)) { element.style.display = 'inline-block'; element.style.minWidth = `${reservedWidth.current}px`; }
        const result = createLayer(element, template, 'character'); layer = result.layer;
        template.textContent = '0123456789';
        const sampleText = template.firstChild!; let advance = 0;
        for (let i = 0; i < 10; i++) { templateRange.setStart(sampleText, i); templateRange.setEnd(sampleText, i + 1); advance = Math.max(advance, templateRange.getBoundingClientRect().width); }
        template.remove();
        const expanded = new Map<HTMLElement, number>(); let extra = 0;
        for (const piece of result.pieces) {
          expanded.set(piece.viewport, parseFloat(piece.viewport.style.left) + extra);
          if (numeric(piece, templateText) && /[0-9]/.test(piece.char)) {
            const padding = parseFloat(piece.ink.style.fontSize) * .18;
            const width = parseFloat(piece.viewport.style.width) - padding * 2;
            extra += Math.max(0, advance - width);
            piece.viewport.style.width = `${advance + padding * 2}px`;
          }
        }
        for (const piece of result.pieces) mask(piece.viewport, 0, 0);
        const staticPieces = result.pieces.filter(p => !numeric(p, templateText)).map(piece => {
          const offset = piece.start < prefix.length ? piece.start : formatted.length - (templateText.length - piece.start);
          const match = target.pieces.find(p => p.start === offset);
          return { ...piece, left: expanded.get(piece.viewport)!, destination: match ? parseFloat(match.viewport.style.left) : parseFloat(piece.viewport.style.left) };
        });
        const digits = result.pieces.filter(p => numeric(p, templateText) && /[0-9]/.test(p.char)).reverse();
        const decimal = new Intl.NumberFormat(locale).formatToParts(1.1).find(p => p.type === 'decimal')?.value;
        const punctuation = result.pieces.filter(p => numeric(p, templateText) && !/[0-9-]/.test(p.char)).map(piece => {
          const matches = target.pieces.filter(p => numeric(p, formatted) && p.char === piece.char);
          const rightIndex = result.pieces.filter(p => numeric(p, templateText) && p.char === piece.char && p.start > piece.start).length;
          const match = matches[matches.length - 1 - rightIndex];
          return { ...piece, left: expanded.get(piece.viewport)!, destination: match ? parseFloat(match.viewport.style.left) : undefined, threshold: piece.char === decimal ? 0 : 10 ** digits.filter(p => p.start > piece.start).length };
        });
        const sign = result.pieces.find(p => numeric(p, templateText) && p.char === '-');
        let place = 0;
        const reels = digits.map(piece => {
          const power = 10 ** place, destination = destinations[place++];
          const reel = document.createElement('span'), pitch = piece.height;
          reel.className = 'fluid-reel';
          for (let digit = 0; digit <= 10; digit++) {
            const cell = document.createElement('span'); cell.className = 'fluid-digit';
            cell.textContent = String(digit % 10); cell.style.height = `${pitch}px`; reel.append(cell);
          }
          piece.ink.textContent = ''; piece.ink.append(reel);
          return { ...piece, reel, power, pitch, left: expanded.get(piece.viewport)!, destination };
        });
        if (!reels.length) { finish(); return; }
        const startTime = performance.now() + Math.max(0, delayMs);
        const duration = Math.max(1, durationMs ?? (precision ? config.numbers.decimalDurationMs : Math.abs(value) < 100 ? config.numbers.smallValueDurationMs : config.numbers.durationMs));
        const paint = (progress: number) => {
          const eased = easeOutQuart(progress), displayed = from + (value - from) * eased;
          const scaled = Math.abs(displayed) * 10 ** precision;
          const settle = easeOutQuart(Math.max(0, (progress - .72) / .28));
          current.current = displayed;
          for (const piece of reels) {
            piece.reel.style.transform = `translateY(${-digitPosition(scaled, piece.power) * piece.pitch}px)`;
            // Suppress leading zeroes while retaining their reserved geometry and carry transitions.
            piece.viewport.style.opacity = piece.power <= 10 ** precision || scaled >= piece.power ? '1' : '0';
            if (piece.destination !== undefined) piece.viewport.style.transform = `translateX(${piece.left - parseFloat(piece.viewport.style.left) + (piece.destination - piece.left) * settle}px)`;
            mask(piece.viewport, fadeTop * (1 - progress), fadeBottom * (1 - progress));
          }
          for (const piece of punctuation) {
            piece.viewport.style.opacity = scaled >= piece.threshold ? '1' : '0';
            if (piece.destination !== undefined) piece.viewport.style.transform = `translateX(${piece.left - parseFloat(piece.viewport.style.left) + (piece.destination - piece.left) * settle}px)`;
          }
          for (const piece of staticPieces) piece.viewport.style.transform = `translateX(${piece.left - parseFloat(piece.viewport.style.left) + (piece.destination - piece.left) * settle}px)`;
          if (sign) sign.viewport.style.opacity = displayed < 0 ? '1' : '0';
        };
        element.setAttribute('data-fluid-active', ''); element.dataset.fluidState = 'playing'; paint(0);
        cancel = schedule(now => {
          const progress = Math.max(0, Math.min(1, (now - startTime) / duration)); paint(progress);
          if (progress === 1) { current.current = value; finish(); return false; } return true;
        });
      } catch { current.current = value; finish(); }
    };
    const requestStart = () => { void document.fonts.ready.then(() => { if (!disposed && !preference.matches) start(); }); };
    const unobserve = trigger === 'viewport' ? whenVisible(element, requestStart) : (requestStart(), () => {});
    const settle = () => { unobserve(); current.current = value; finish(); };
    const resize = () => { settle(); element.style.removeProperty('min-width'); element.style.removeProperty('display'); reservedWidth.current = source.getBoundingClientRect().width; };
    const untheme = onThemeChange(() => { if (layer) settle(); });
    const reduce = () => { if (preference.matches) settle(); };
    const fontChanged = () => { if (layer) settle(); };
    preference.addEventListener('change', reduce); window.addEventListener('resize', resize); document.fonts.addEventListener('loadingdone', fontChanged);
    return () => { disposed = true; unobserve(); untheme(); finish(); preference.removeEventListener('change', reduce); window.removeEventListener('resize', resize); document.fonts.removeEventListener('loadingdone', fontChanged); };
  }, [value, precision, formatted, prefix, suffix, locale, durationMs, delayMs, trigger, disabled, play, fadeTop, fadeBottom]);
  return <span {...attributes} ref={root} className={`fluid-root ${className}`}><span className="fluid-source">{formatted}</span></span>;
}
export function FluidPercentage(props: Omit<FluidNumberProps, 'suffix'>) { return <FluidNumber decimals={2} {...props} suffix="%" />; }
