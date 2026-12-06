import { useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from "react";
import { swipeDirection, wrapProjectIndex } from "../components/data/projectDeck";

export function useProjectDeck(count: number, initialIndex = 0) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const deckRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClick = useRef(false);

  function select(index: number) {
    // A selected background button becomes hidden; an outgoing action becomes
    // inert. Move focus to the deck first, without moving the page.
    const focused = document.activeElement;
    if (focused instanceof Element && deckRef.current?.contains(focused) && focused.closest(".deck-card")) {
      deckRef.current.focus({ preventScroll: true });
    }
    setActiveIndex(wrapProjectIndex(index, count));
  }
  function move(direction: number) {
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
    suppressClick.current = false;
    if (!event.isPrimary || event.pointerType === "mouse" ||
      (event.target instanceof Element && event.target.closest("a"))) return;
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      event.currentTarget.setPointerCapture(event.pointerId);
      suppressClick.current = true;
    }
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.id !== event.pointerId) return;
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y);
    if (direction) {
      suppressClick.current = true;
      move(direction);
    }
  }
  return {
    activeIndex, deckRef, select, move, onKeyDown,
    gestures: {
      onPointerDown, onPointerMove, onPointerUp,
      onPointerCancel: () => { gesture.current = null; },
      onClickCapture: (event: MouseEvent) => {
        if (suppressClick.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }
      },
    },
  };
}
