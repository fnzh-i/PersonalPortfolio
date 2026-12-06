import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from "react";
import { deckGestureConfig, resistDrag, swipeDirection, wrapProjectIndex } from "../components/data/projectDeck";

export function useProjectDeck(count: number, initialIndex = 0) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const deckRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    x: number; y: number; id: number; width: number; dragging: boolean;
    samples: { x: number; time: number }[];
  } | null>(null);
  const suppressClick = useRef(false);
  const reset = useCallback(() => {
    const stage = deckRef.current?.querySelector<HTMLElement>(".deck-stage");
    const current = gesture.current;
    gesture.current = null;
    if (!stage) return;
    stage.removeAttribute("data-dragging");
    stage.style.removeProperty("--drag-x");
    stage.style.removeProperty("--drag-rotation");
    stage.style.removeProperty("--drag-reveal");
    if (current && stage.hasPointerCapture(current.id)) stage.releasePointerCapture(current.id);
  }, []);
  useEffect(() => {
    const cancel = () => reset();
    const theme = new MutationObserver(cancel);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", cancel);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      reset();
      theme.disconnect();
      window.removeEventListener("resize", cancel);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [reset]);

  function select(index: number) {
    reset();
    // A selected background button becomes hidden; an outgoing action becomes
    // inert. Move focus to the deck first, without moving the page.
    const focused = document.activeElement;
    if (focused instanceof Element && deckRef.current?.contains(focused) && focused.closest(".deck-card")) {
      deckRef.current.focus({ preventScroll: true });
    }
    setActiveIndex(wrapProjectIndex(index, count));
  }
  function move(direction: number) {
    reset();
    // Functional state supports rapid successive input without stale indices.
    const focused = document.activeElement;
    if (focused instanceof Element && deckRef.current?.contains(focused) && focused.closest(".deck-card")) {
      deckRef.current.focus({ preventScroll: true });
    }
    setActiveIndex((index) => wrapProjectIndex(index + direction, count));
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable=true]"))) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || gesture.current) { reset(); return; }
    suppressClick.current = false;
    if (event.button !== 0 || !(event.target instanceof Element) ||
      !event.target.closest('.deck-card[data-position="active"]') ||
      event.target.closest('a, button, input, textarea, select, [contenteditable=true]')) return;
    const card = event.target.closest<HTMLElement>(".deck-card")!;
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId,
      width: card.offsetWidth, dragging: false, samples: [{ x: event.clientX, time: event.timeStamp }] };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.dragging) {
      if (Math.abs(dy) > deckGestureConfig.dragStartThreshold && Math.abs(dy) >= Math.abs(dx)) { reset(); return; }
      if (Math.abs(dx) < deckGestureConfig.dragStartThreshold || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
      start.dragging = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
      window.getSelection()?.removeAllRanges();
    }
    start.samples.push({ x: event.clientX, time: event.timeStamp });
    start.samples = start.samples.filter(sample => event.timeStamp - sample.time <= 100);
    const displacement = resistDrag(dx, start.width);
    event.currentTarget.style.setProperty("--drag-x", `${displacement}px`);
    event.currentTarget.style.setProperty("--drag-rotation", `${Math.max(-4, Math.min(4, displacement / start.width * 12))}deg`);
    event.currentTarget.style.setProperty("--drag-reveal", `${Math.min(1, Math.abs(dx) / start.width) * .28}`);
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const sample = start.samples.find(sample => event.timeStamp - sample.time <= 100);
    const elapsed = sample ? event.timeStamp - sample.time : 0;
    const velocity = sample && elapsed > 0 ? (event.clientX - sample.x) / elapsed : 0;
    const direction = start.dragging ? swipeDirection(event.clientX - start.x, event.clientY - start.y, start.width, velocity) : 0;
    reset();
    if (direction) move(direction);
  }
  return {
    activeIndex, deckRef, select, move, onKeyDown,
    gestures: {
      onPointerDown, onPointerMove, onPointerUp,
      onPointerCancel: reset,
      onPointerLeave: () => { if (!gesture.current?.dragging) reset(); },
      onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
        // Touch starts with implicit capture on the artwork. Its release when
        // capture transfers to the stage must not cancel the new drag.
        if (event.target === event.currentTarget) reset();
      },
      onDragStart: (event: React.DragEvent) => { event.preventDefault(); },
      onClickCapture: (event: MouseEvent) => {
        if (suppressClick.current && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }
      },
    },
  };
}
