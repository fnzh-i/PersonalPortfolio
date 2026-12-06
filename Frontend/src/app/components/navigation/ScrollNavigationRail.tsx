import { useEffect, useState } from "react";
import { Link } from "react-router";
import useActiveSection from "../../hooks/useActiveSection";

export default function ScrollNavigationRail({
  enabled,
}: {
  enabled: boolean;
}) {
  const { sections, activeId, fits } = useActiveSection(enabled);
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
      className="scroll-rail"
      aria-label="Page sections"
      data-labels-dismissed={labelsDismissed}
    >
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
          </li>
        ))}
      </ol>
    </nav>
  );
}
