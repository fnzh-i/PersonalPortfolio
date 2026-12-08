import { useEffect, useRef, useState } from "react";
import {
  PORTRAIT_DIRECTIONS,
  portraitDirection,
  portraitSource,
  type PortraitPose,
} from "../services/portrait";

export default function HeroPortrait() {
  const media = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<PortraitPose>("default");

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    const tracking = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const ready = new Set<PortraitPose>(["default"]);
    let wanted: PortraitPose = "default";
    let lastPointer: { x: number; y: number } | undefined;
    let visible = true;
    let alive = true;
    let frame = 0;

    const show = (next: PortraitPose) => {
      wanted = next;
      if (ready.has(next))
        setPose((current) => (current === next ? current : next));
    };
    const reset = () => {
      lastPointer = undefined;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      show("default");
    };
    const update = () => {
      frame = 0;
      if (!lastPointer || !tracking.matches || !visible) return;
      const bounds = element.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      // Direct hover retains the requested thumbs-up. Elsewhere, look toward the cursor.
      if (
        lastPointer.x >= bounds.left &&
        lastPointer.x <= bounds.right &&
        lastPointer.y >= bounds.top &&
        lastPointer.y <= bounds.bottom
      ) {
        show("default");
        return;
      }
      const dx =
        (lastPointer.x - (bounds.left + bounds.width * 0.5)) /
        (bounds.width * 0.5);
      const dy =
        (lastPointer.y - (bounds.top + bounds.height * 0.45)) /
        (bounds.height * 0.5);
      show(portraitDirection(dx, dy, wanted));
    };
    const schedule = () => {
      if (!frame && tracking.matches && visible && lastPointer)
        frame = window.requestAnimationFrame(update);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !tracking.matches) return;
      lastPointer = { x: event.clientX, y: event.clientY };
      schedule();
    };
    let preloaded = false;
    const preload = () => {
      if (!tracking.matches || preloaded) return;
      preloaded = true;
      for (const direction of PORTRAIT_DIRECTIONS) {
        const image = new Image();
        image.decoding = "async";
        image.fetchPriority = "low";
        image.src = portraitSource(direction);
        void image
          .decode()
          .then(() => {
            if (!alive) return;
            ready.add(direction);
            if (wanted === direction) setPose(direction);
          })
          .catch(() => {
            /* Keep the last available portrait if one pose cannot load. */
          });
      }
    };
    const change = () => {
      if (tracking.matches) preload();
      else reset();
    };
    const visibility = () => {
      if (document.hidden) reset();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        preload();
        schedule();
      } else reset();
    });
    observer.observe(element);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", visibility);
    tracking.addEventListener("change", change);

    return () => {
      alive = false;
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("blur", reset);
      document.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", visibility);
      tracking.removeEventListener("change", change);
    };
  }, []);

  return (
    <figure className="hero-portrait">
      <div className="figure-label">
        <span>FIG. 01 — THE PERSON BEHIND FN.SH</span>
        <span aria-hidden="true">↗</span>
      </div>
      <div className="hero-portrait-media" data-bit-perch-surface="true" ref={media} data-pose={pose}>
        <span className="bit-portrait-anchor" data-bit-anchor="portrait" data-bit-zone="locked" aria-hidden="true"/>
        <img
          src={portraitSource(pose)}
          alt="Evert Matthew Matias, newspaper-style halftone portrait"
          width="768"
          height="768"
          fetchPriority="high"
          decoding="async"
        />
        <img
          className="hero-portrait-hover"
          src={portraitSource("hover")}
          alt=""
          aria-hidden="true"
          width="768"
          height="768"
          fetchPriority="low"
          decoding="async"
        />
      </div>
      <figcaption>
        <span>EVERT MATTHEW MATIAS</span>
        <span className="accent">MAKATI, PH ↗</span>
      </figcaption>
    </figure>
  );
}
