import type { InterfaceAudio } from "./interfaceAudio";

export const INTERACTIVE_SELECTOR = [
  "a[href]", "button", "input:not([type='hidden'])", "select", "textarea", "summary",
  ...["button", "link", "tab", "menuitem", "menuitemcheckbox", "menuitemradio", "checkbox", "radio", "switch", "combobox", "slider", "spinbutton"].map(role => `[role='${role}']`),
  "[data-interactive]", "[data-sound='hover']",
].join(",");

export function interactiveTarget(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  const element = target.closest(INTERACTIVE_SELECTOR);
  if (!element || target.closest('[data-sound="off"]') ||
      element.closest('[inert], [hidden], [aria-hidden="true"], [aria-disabled="true"]') ||
      element.matches(":disabled") || !element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
  if (element instanceof HTMLAnchorElement) {
    const href = element.getAttribute("href")?.trim();
    if (!href || /^javascript:/i.test(href)) return null;
  }
  return element;
}

export function delegateInterfaceSound(audio: InterfaceAudio) {
  const eligibleClicks = new WeakSet<MouseEvent>();
  const captureClick = (event: MouseEvent) => {
    if (event.isTrusted && interactiveTarget(event.target)) eligibleClicks.add(event);
  };
  const click = (event: MouseEvent) => {
    // Bubble after component handlers so a completed drag can suppress its click.
    // Capture eligibility first because route navigation may remove the target.
    if (eligibleClicks.has(event)) void audio.activate().then(ready => { if (ready) audio.play("press", event.target instanceof Element ? event.target : null); });
  };
  let keyboardIntent = false;
  let pointer: { x: number; y: number } | undefined;
  const pointermove = (event: PointerEvent) => {
    if (event.isTrusted && event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
  };
  const pointerout = (event: PointerEvent) => {
    if (event.relatedTarget === null) pointer = undefined;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pointerover = (event: PointerEvent) => {
    if (!event.isTrusted || event.pointerType !== "mouse" || event.buttons !== 0) return;
    // Layout, scrolling and newly mounted content can change the hit target
    // under a stationary cursor. Only a deliberate pointer entry gets a tick.
    if (pointer && pointer.x === event.clientX && pointer.y === event.clientY) return;
    const eligible = interactiveTarget(event.target);
    // A project cover is one hover sound surface, including its nested links.
    const target = eligible?.closest("[data-sound-surface]") ?? eligible;
    const related = interactiveTarget(event.relatedTarget);
    const previous = related?.closest("[data-sound-surface]") ?? related;
    if (target && previous !== target) audio.play("hover", target);
  };
  const pointerdown = (event: PointerEvent) => {
    keyboardIntent = false;
    if (event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
    if (event.isTrusted && interactiveTarget(event.target)) void audio.activate();
  };
  const keydown = (event: KeyboardEvent) => {
    keyboardIntent = false;
    if (!event.isTrusted || event.altKey || event.ctrlKey || event.metaKey) return;
    if (["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      keyboardIntent = true;
      clearTimeout(timer);
      timer = setTimeout(() => { keyboardIntent = false; }, 0);
    }
    if (keyboardIntent || event.key === "Enter" || event.key === " ") void audio.activate();
  };
  const focusin = (event: FocusEvent) => {
    if (!keyboardIntent) return;
    keyboardIntent = false;
    const target = interactiveTarget(event.target);
    if (target && interactiveTarget(event.relatedTarget) !== target) audio.play("hover", target);
  };
  const restore = () => { pointer = undefined; void audio.restore(); };
  const visibility = () => { keyboardIntent = false; pointer = undefined; if (document.hidden) audio.hide(); else restore(); };
  const pagehide = () => { keyboardIntent = false; pointer = undefined; audio.hide(); };
  document.addEventListener("click", captureClick, true);
  document.addEventListener("click", click);
  window.addEventListener("focus", restore);
  window.addEventListener("pageshow", restore);
  window.addEventListener("pagehide", pagehide);
  document.addEventListener("pointermove", pointermove, { capture: true, passive: true });
  document.addEventListener("pointerout", pointerout, true);
  document.addEventListener("pointerover", pointerover, true);
  document.addEventListener("pointerdown", pointerdown, true);
  document.addEventListener("keydown", keydown, true);
  document.addEventListener("focusin", focusin, true);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    document.removeEventListener("click", captureClick, true);
    document.removeEventListener("click", click);
    window.removeEventListener("focus", restore);
    window.removeEventListener("pageshow", restore);
    window.removeEventListener("pagehide", pagehide);
    clearTimeout(timer);
    document.removeEventListener("pointermove", pointermove, true);
    document.removeEventListener("pointerout", pointerout, true);
    document.removeEventListener("pointerover", pointerover, true);
    document.removeEventListener("pointerdown", pointerdown, true);
    document.removeEventListener("keydown", keydown, true);
    document.removeEventListener("focusin", focusin, true);
    document.removeEventListener("visibilitychange", visibility);
  };
}
