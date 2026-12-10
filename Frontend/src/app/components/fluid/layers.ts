import type { FluidMode } from './config';

export interface Piece { viewport: HTMLSpanElement; ink: HTMLSpanElement; group: number; height: number; char: string; start: number }
const typography = ['font-family','font-size','font-weight','font-style','font-stretch','font-variant','font-feature-settings','font-variation-settings','font-kerning','letter-spacing','text-transform','text-decoration','color','direction'] as const;

// Measure the untouched source only at preparation. The overlay never contributes to flow.
// Range coordinates retain native wrapping, styled inline punctuation and original spacing.
export function createLayer(root: HTMLElement, source: HTMLElement, mode: FluidMode) {
  const layer = document.createElement('span');
  layer.className = 'fluid-layer'; layer.ariaHidden = 'true'; layer.dataset.bitIgnore = 'true';
  root.append(layer);
  const origin = layer.getBoundingClientRect();
  const pieces: Piece[] = [];
  const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let node: Node | null, index = 0, textOffset = 0;
  const lines: number[] = [];
  while ((node = walker.nextNode())) {
    const content = node.textContent ?? '';
    const segments = mode === 'character'
      ? [...segmenter.segment(content)].map(part => ({ text: part.segment, offset: part.index }))
      : [...content.matchAll(/\S+/gu)].map(part => ({ text: part[0], offset: part.index }));
    for (const segment of segments) {
      if (!segment.text.trim()) continue;
      const range = document.createRange();
      range.setStart(node, segment.offset); range.setEnd(node, segment.offset + segment.text.length);
      // Skip motion for a token that wraps internally; native rendering stays intact.
      if (range.getClientRects().length > 1) { layer.remove(); throw new Error("Wrapped token: retain native text"); }
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const style = getComputedStyle(node.parentElement!);
      const pad = parseFloat(style.fontSize) * .18;
      const viewport = document.createElement('span'); viewport.className = 'fluid-viewport';
      const ink = document.createElement('span'); ink.className = 'fluid-ink'; ink.textContent = segment.text;
      for (const property of typography) ink.style.setProperty(property, style.getPropertyValue(property));
      ink.style.lineHeight = 'normal';
      Object.assign(viewport.style, { left: `${rect.left - origin.left - pad}px`, top: `${rect.top - origin.top - pad}px`, width: `${rect.width + pad * 2}px`, height: `${rect.height + pad * 2}px` });
      viewport.append(ink); layer.append(viewport);
      const probe = document.createRange(); probe.selectNodeContents(ink);
      const actual = probe.getBoundingClientRect();
      ink.style.left = `${rect.left - actual.left}px`;
      ink.style.top = `${rect.top - actual.top}px`;
      let group = index++;
      if (mode === 'block') group = 0;
      if (mode === 'line') {
        let line = lines.findIndex(top => Math.abs(top - rect.top) < 3);
        if (line < 0) { line = lines.length; lines.push(rect.top); }
        group = line;
      }
      pieces.push({ viewport, ink, group, height: rect.height + pad * 2, char: segment.text, start: textOffset + segment.offset });
    }
    textOffset += content.length;
  }
  return { layer, pieces };
}

export function mask(viewport: HTMLElement, top: number, bottom: number) {
  viewport.style.setProperty('--fluid-top', `${Math.max(0, Math.min(.45, top)) * 100}%`);
  viewport.style.setProperty('--fluid-bottom', `${Math.max(0, Math.min(.45, bottom)) * 100}%`);
}
