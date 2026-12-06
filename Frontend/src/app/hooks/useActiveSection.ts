import { useEffect, useState } from "react";

export interface SectionPosition {
  id: string;
  top: number;
}
interface RegisteredSection extends SectionPosition {
  label: string;
  element: HTMLElement;
}
interface Outline {
  sections: RegisteredSection[];
  activeId: string | null;
  fits: boolean;
}

// Section starts, rather than intersection ratios, work for nested, short and tall sections.
export function activeSectionAt(
  sections: SectionPosition[],
  scrollY: number,
  viewportHeight: number,
  documentHeight: number,
  headerHeight: number,
  previousId: string | null = null,
): string | null {
  if (!sections.length) return null;
  const maximum = Math.max(0, documentHeight - viewportHeight);
  if (maximum <= 1 || scrollY <= 1) return sections[0].id;
  if (scrollY >= maximum - 2) return sections.at(-1)!.id;
  const reference = scrollY + Math.min(headerHeight + 24, viewportHeight / 2);
  let index = 0;
  for (let next = 1; next < sections.length; next++) {
    if (sections[next].top > reference) break;
    index = next;
  }
  const previous = sections.findIndex((section) => section.id === previousId);
  if (previous >= 0 && Math.abs(previous - index) === 1) {
    const boundary = sections[index > previous ? index : previous].top;
    if (Math.abs(reference - boundary) < 4) return previousId;
  }
  return sections[index].id;
}

export default function useActiveSection(enabled: boolean): Outline {
  const [outline, setOutline] = useState<Outline>({
    sections: [],
    activeId: null,
    fits: false,
  });
  useEffect(() => {
    if (!enabled) return;
    const main = document.getElementById("main-content");
    const contact = document.getElementById("contact");
    const header = document.querySelector<HTMLElement>(".site-header");
    const headerBar = header?.querySelector<HTMLElement>(".nav-bar");
    const roots = [main, contact].filter((root) => root !== null);
    let sections: RegisteredSection[] = [];
    let activeId: string | null = null;
    let fits = false;
    let headerHeight = 80;
    let documentHeight = 0;
    let viewportHeight = 0;
    let frame = 0;
    let dirty = true;
    let disposed = false;

    const measure = () => {
      const seen = new Set<string>();
      const candidates = roots.flatMap((root) => [
        ...(root.matches("[data-scroll-label][id]") ? [root] : []),
        ...root.querySelectorAll<HTMLElement>("[data-scroll-label][id]"),
      ]);
      const next = candidates
        .flatMap((element) => {
          const label = element.dataset.scrollLabel?.trim();
          if (
            !label ||
            seen.has(element.id) ||
            element.closest('[hidden], [aria-hidden="true"], [inert]')
          )
            return [];
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          if (
            !rect.width ||
            !rect.height ||
            style.visibility === "hidden" ||
            style.display === "none"
          )
            return [];
          seen.add(element.id);
          return [
            { id: element.id, label, element, top: rect.top + window.scrollY },
          ];
        })
        .sort((a, b) => a.top - b.top);
      const changed =
        next.length !== sections.length ||
        next.some(
          (section, i) =>
            section.id !== sections[i].id ||
            section.label !== sections[i].label ||
            section.element !== sections[i].element,
        );
      if (changed) {
        resize.disconnect();
        intersection.disconnect();
        resize.observe(document.body);
        if (header) resize.observe(header);
        for (const section of next) {
          resize.observe(section.element);
          intersection.observe(section.element);
        }
      }
      sections = next;
      // The mobile menu closes before anchor navigation; its expanded height isn't an offset.
      headerHeight =
        (headerBar ?? header)?.getBoundingClientRect().height ?? 80;
      documentHeight = document.documentElement.scrollHeight;
      viewportHeight = window.innerHeight;
      // Land beyond the hysteresis band, so a completed anchor jump selects its target.
      const offset = `${headerHeight + 16}px`;
      if (
        document.documentElement.style.getPropertyValue(
          "--section-scroll-offset",
        ) !== offset
      )
        document.documentElement.style.setProperty(
          "--section-scroll-offset",
          offset,
        );
      dirty = false;
      return changed;
    };
    const update = () => {
      frame = 0;
      const changed = dirty ? measure() : false;
      const nextActive = activeSectionAt(
        sections,
        window.scrollY,
        viewportHeight,
        documentHeight,
        headerHeight,
        activeId,
      );
      const nextFits =
        sections.length > 1 &&
        sections.length * 44 <= viewportHeight - headerHeight * 2 &&
        documentHeight > viewportHeight + 1;
      if (changed || nextActive !== activeId || nextFits !== fits) {
        activeId = nextActive;
        fits = nextFits;
        setOutline({ sections, activeId, fits });
      }
    };
    const schedule = () => {
      if (!disposed && !frame) frame = requestAnimationFrame(update);
    };
    const invalidate = () => {
      dirty = true;
      schedule();
    };
    const resize = new ResizeObserver(invalidate);
    const intersection = new IntersectionObserver(invalidate, {
      threshold: [0, 1],
    });
    const mutation = new MutationObserver(() => {
      invalidate();
      // New/removed sections are discovered during the next scheduled measurement.
    });
    for (const root of roots)
      mutation.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          "id",
          "data-scroll-label",
          "hidden",
          "aria-hidden",
          "inert",
          "class",
          "style",
        ],
      });
    // Intersection callbacks wake tracking at section boundaries; cached starts select the active item.
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", invalidate, { passive: true });
    window.addEventListener("pageshow", invalidate);
    document.fonts.addEventListener("loadingdone", invalidate);
    void document.fonts.ready.then(invalidate);
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      mutation.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("pageshow", invalidate);
      document.fonts.removeEventListener("loadingdone", invalidate);
      document.documentElement.style.removeProperty("--section-scroll-offset");
    };
  }, [enabled]);
  return outline;
}
