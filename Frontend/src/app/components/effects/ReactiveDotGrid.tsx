import { useEffect, useRef } from 'react';
import { dotGridConfig as config, frameSmoothing, proximityIntensity } from '../../config/backgroundEffects';

/** One persistent canvas. Resting pixels are cached; only two local patches
 * (previous/current interaction) are restored each frame. No React animation state. */
export default function ReactiveDotGrid() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !config.enabled) return;
    const cache = document.createElement('canvas');
    const resting = cache.getContext('2d');
    if (!resting) return;
    const pointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const { spacing, baseSize, interactionRadius: radius } = config;
    const origin = spacing / 2;
    let gridY = origin, scrollDirty = false;
    let pattern: CanvasPattern | null = null;
    let tileScale = 1;
    let width = 0, height = 0, dpr = 1, frame = 0, previousTime = 0;
    let targetX = 0, targetY = 0, x = 0, y = 0, strength = 0;
    let active = false, hasPosition = false, dirty = false;
    let oldX = 0, oldY = 0, exitTime = 0, exitStrength = 0;
    let neutral = [0, 0, 0], accent = [0, 0, 0];
    const allowed = () => (!config.staticOnTouch || pointer.matches) &&
      (!config.respectReducedMotion || !reduced.matches) && !document.hidden;
    const color = (token: string) => {
      // Let the browser resolve semantic CSS colors rather than assume hex tokens.
      const probe = document.createElement('span');
      probe.style.color = `var(${token})`;
      canvas.append(probe);
      const channels = getComputedStyle(probe).color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      probe.remove();
      return channels;
    };
    const schedule = () => {
      if (!frame && !document.hidden && (scrollDirty || (allowed() && (active || strength > 0)))) frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    };
    const reset = () => {
      stop();
      active = hasPosition = dirty = false;
      strength = 0;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(cache, 0, 0, cache.width / dpr, cache.height / dpr);
    };
    // Restore an integer-device-pixel rectangle so fractional DPR never leaves seams.
    const restore = (cx: number, cy: number) => {
      const pad = radius + baseSize * config.maxScale;
      const left = Math.max(0, Math.floor((cx - pad) * dpr));
      const top = Math.max(0, Math.floor((cy - pad) * dpr));
      const right = Math.min(cache.width, Math.ceil((cx + pad) * dpr));
      const bottom = Math.min(cache.height, Math.ceil((cy + pad) * dpr));
      if (right <= left || bottom <= top) return;
      ctx.clearRect(left / dpr, top / dpr, (right - left) / dpr, (bottom - top) / dpr);
      ctx.drawImage(cache, left, top, right - left, bottom - top,
        left / dpr, top / dpr, (right - left) / dpr, (bottom - top) / dpr);
    };
    const paintResting = () => {
      gridY = origin - (window.scrollY % spacing);
      pattern?.setTransform(new DOMMatrix().translate(0, -(window.scrollY % spacing)).scale(tileScale));
      resting.clearRect(0, 0, width, height);
      if (pattern) {
        resting.fillStyle = pattern;
        resting.fillRect(0, 0, width, height);
      }
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(cache, 0, 0, cache.width / dpr, cache.height / dpr);
      dirty = scrollDirty = false;
    };
    const draw = (time: number) => {
      frame = 0;
      if (scrollDirty) paintResting();
      if (!allowed()) { reset(); return; }
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 1000 / 60;
      previousTime = time;
      const movement = frameSmoothing(config.positionSmoothing, elapsed);
      x += (targetX - x) * movement;
      y += (targetY - y) * movement;
      if (active) strength += (1 - strength) * frameSmoothing(config.intensitySmoothing, elapsed);
      else strength = exitStrength * proximityIntensity(time - exitTime, config.fadeOutDuration);
      const settled = Math.abs(x - targetX) < 0.05 && Math.abs(y - targetY) < 0.05;
      if (settled) { x = targetX; y = targetY; }
      if (active && 1 - strength < 0.001) strength = 1;
      if (dirty) restore(oldX, oldY);
      restore(x, y);
      if (strength > 0) {
        const firstCol = Math.max(0, Math.ceil((x - radius - origin) / spacing));
        const lastCol = Math.min(Math.floor((width - origin) / spacing), Math.floor((x + radius - origin) / spacing));
        const firstRow = Math.max(0, Math.ceil((y - radius - gridY) / spacing));
        const lastRow = Math.min(Math.floor((height - gridY) / spacing), Math.floor((y + radius - gridY) / spacing));
        for (let row = firstRow; row <= lastRow; row++) {
          const dy = gridY + row * spacing;
          for (let col = firstCol; col <= lastCol; col++) {
            const dx = origin + col * spacing;
            const intensity = proximityIntensity(Math.hypot(dx - x, dy - y), radius) * strength;
            if (intensity <= 0) continue;
            const size = baseSize * (1 + (config.maxScale - 1) * intensity);
            const opacity = config.baseOpacity + (config.maxOpacity - config.baseOpacity) * intensity;
            const r = neutral[0] + (accent[0] - neutral[0]) * intensity;
            const g = neutral[1] + (accent[1] - neutral[1]) * intensity;
            const b = neutral[2] + (accent[2] - neutral[2]) * intensity;
            // Replace the resting square, rather than layer a second dot over it.
            ctx.clearRect(dx - baseSize / 2, dy - baseSize / 2, baseSize, baseSize);
            ctx.fillStyle = `rgba(${r},${g},${b},${opacity})`;
            ctx.fillRect(dx - size / 2, dy - size / 2, size, size);
          }
        }
      }
      oldX = x; oldY = y; dirty = strength > 0;
      if ((active && (!settled || strength < 1)) || (!active && strength > 0)) schedule();
      else previousTime = 0;
    };
    const rebuild = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      dpr = Math.min(window.devicePixelRatio || 1, config.maxDevicePixelRatio);
      canvas.width = cache.width = Math.ceil(width * dpr);
      canvas.height = cache.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      resting.setTransform(dpr, 0, 0, dpr, 0, 0);
      neutral = color(config.neutralToken); accent = color(config.accentToken);
      const tile = document.createElement('canvas');
      tile.width = tile.height = Math.ceil(spacing * dpr);
      tileScale = spacing / tile.width;
      const tileContext = tile.getContext('2d')!;
      tileContext.setTransform(1 / tileScale, 0, 0, 1 / tileScale, 0, 0);
      tileContext.fillStyle = `rgba(${neutral.join(',')},${config.baseOpacity})`;
      tileContext.fillRect(origin - baseSize / 2, origin - baseSize / 2, baseSize, baseSize);
      pattern = resting.createPattern(tile, 'repeat');
      // Pattern coordinates use CSS pixels even when its bitmap is high-density.
      pattern?.setTransform(new DOMMatrix().scale(tileScale));
      paintResting();
      schedule();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') { if (active || strength) reset(); return; }
      if (!allowed()) return;
      targetX = event.clientX; targetY = event.clientY;
      if (!hasPosition) { x = targetX; y = targetY; hasPosition = true; }
      active = true;
      schedule();
    };
    const leave = () => {
      if (!active) return;
      active = false;
      exitTime = performance.now(); exitStrength = strength;
      schedule();
    };
    const out = (event: PointerEvent) => { if (!event.relatedTarget) leave(); };
    const visibility = () => { if (document.hidden) reset(); else { scrollDirty = true; schedule(); } };
    const scroll = () => { scrollDirty = true; schedule(); };
    const capability = () => { if (!allowed()) reset(); };
    const resize = new ResizeObserver(rebuild);
    const theme = new MutationObserver(rebuild);
    // Re-arm on DPR changes, including moving the window between displays.
    let density = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const densityChange = () => {
      density.removeEventListener('change', densityChange);
      density = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      density.addEventListener('change', densityChange);
      rebuild();
    };
    rebuild();
    resize.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style'] });
    density.addEventListener('change', densityChange);
    pointer.addEventListener('change', capability);
    reduced.addEventListener('change', capability);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerout', out, { passive: true });
    window.addEventListener('pointercancel', leave, { passive: true });
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      stop(); resize.disconnect(); theme.disconnect();
      density.removeEventListener('change', densityChange);
      pointer.removeEventListener('change', capability);
      reduced.removeEventListener('change', capability);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerout', out);
      window.removeEventListener('pointercancel', leave);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', visibility);
      cache.width = cache.height = 0;
    };
  }, []);
  return config.enabled ? <canvas ref={ref} className="reactive-dot-grid" data-bit-obstacle="soft" aria-hidden="true" /> : null;
}
