import { useEffect, useState, type RefObject } from "react";
export function usePresenceClock(
  active: boolean,
  target: RefObject<HTMLElement | null>,
  until?: number,
) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active || !target.current) return;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const updateTime = () => {
      const time = Date.now();
      setNow(time);
      if (until !== undefined && time >= until && timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const sync = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
      if (visible && !document.hidden) {
        updateTime();
        if (until === undefined || Date.now() < until)
          timer = setInterval(updateTime, 1000);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(target.current);
    const frame = requestAnimationFrame(sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (timer !== undefined) clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, target, until]);
  return now;
}
