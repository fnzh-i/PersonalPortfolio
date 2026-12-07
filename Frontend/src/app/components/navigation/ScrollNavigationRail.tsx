import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import useAudioRail from "../../hooks/useAudioRail";
import useActiveSection from "../../hooks/useActiveSection";

export default function ScrollNavigationRail({
  enabled,
}: {
  enabled: boolean;
}) {
  const { sections, activeId, fits, markers, activeMarker } = useActiveSection(enabled);
  const nav = useRef<HTMLElement>(null);
  useAudioRail(nav, enabled && fits, markers.length);
  const [labelsDismissed, setLabelsDismissed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLabelsDismissed(true);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [enabled]);
  if (!enabled || !fits) return null;
  return (
    <nav
      ref={nav}
      className="scroll-rail"
      aria-label="Page sections"
      aria-describedby="scroll-rail-instructions"
      data-labels-dismissed={labelsDismissed}
      onKeyDown={(event) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a, button")];
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        event.preventDefault();
        items[next]?.focus();
      }}
    >
      <p id="scroll-rail-instructions" className="sr-only">
        Use Up and Down arrow keys to explore section progress, Home or End to
        reach the first or last marker, and Enter to navigate.
        Spotify motion is an ambient playback-status cue, not synchronized audio.
      </p>
      <ol>
        {sections.map(({ id, label, element }) => (
          <li key={id}>
            <Link
              to={`#${encodeURIComponent(id)}`}
              preventScrollReset
              aria-label={label}
              aria-current={activeId === id ? "location" : undefined}
              onPointerEnter={() => setLabelsDismissed(false)}
              onFocus={() => setLabelsDismissed(false)}
              onClick={(event) => {
                if (
                  event.detail === 0 &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey
                )
                  element.focus({ preventScroll: true });
              }}
            >
              <span className="scroll-rail-label" aria-hidden="true">
                {label}
              </span>
              <span className="scroll-rail-line" aria-hidden="true" />
            </Link>
            {markers.filter((marker) => marker.sectionId === id && marker.progress > 0).map((marker) => (
              <button key={marker.id} type="button" tabIndex={-1}
                className="scroll-rail-minor" data-progress={marker.progress}
                data-active={activeMarker === marker.id}
                aria-label={`${label} — ${marker.progress * 100}% progress`}
                onPointerEnter={() => setLabelsDismissed(false)} onFocus={() => setLabelsDismissed(false)}
                onClick={() => window.scrollTo({ top: marker.top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
                <span className="scroll-rail-label" aria-hidden="true">{label} / {marker.progress * 100}%</span>
                <span className="scroll-rail-line" aria-hidden="true" />
              </button>
            ))}
          </li>
        ))}
      </ol>
    </nav>
  );
}
