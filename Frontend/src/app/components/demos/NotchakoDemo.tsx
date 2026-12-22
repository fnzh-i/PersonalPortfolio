import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import FluidNumber from "../fluid/FluidNumber";
import FluidText from "../fluid/FluidText";
import FluidTextTransition from "../fluid/FluidTextTransition";
import { CLOSE_DELAY_MS, NOTCH_SIZES, NOTCH_SPRINGS, SQUASH, springEasing, type NotchPage } from "./notchakoMotion";
import "./notchako-demo.css";

const OPEN = springEasing(NOTCH_SPRINGS.open);
const CLOSE = springEasing(NOTCH_SPRINGS.close);
const PAGES: { id: NotchPage; label: string; icon: ReactNode }[] = [
  { id: "home", label: "Home", icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { id: "shelf", label: "Shelf", icon: <path d="M3 13h5l1.5 2.5h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z" /> },
  { id: "custom", label: "Customize", icon: <path d="M3 4h7v7H3zM14 4h7v4h-7zM14 12h7v8h-7zM3 15h7v5H3z" /> },
];
// Sample content only. Nothing here reads the visitor’s files, media, or devices.
const SHELF = [
  { name: "Sunset.png", fill: "linear-gradient(135deg,#ff9f0a,#ff375f 60%,#bf5af2)" },
  { name: "Wallpaper.png", fill: "linear-gradient(160deg,#5e5ce6,#0a84ff 55%,#30d1c8)" },
  { name: "Calculator.app", fill: "linear-gradient(180deg,#8e8e93,#5b5b60)" },
];
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const tick = () => { setNow(new Date()); timer = window.setTimeout(tick, 60000 - Date.now() % 60000 + 30); };
    timer = window.setTimeout(tick, 60000 - Date.now() % 60000 + 30);
    return () => clearTimeout(timer);
  }, []);
  return now;
}

function Icon({ children, filled = false, size = 15 }: { children: ReactNode; filled?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor"
    strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{children}</svg>;
}

function Clock() {
  const now = useMinuteClock();
  const hours = now.getHours() % 12 || 12;
  const time = `${hours}:${String(now.getMinutes()).padStart(2, "0")}`;
  return <div className="nk-clock">
    <p><FluidTextTransition className="nk-time">{time}</FluidTextTransition><span>{now.getHours() < 12 ? "AM" : "PM"}</span></p>
    <p className="nk-muted">{now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
  </div>;
}

function NowPlaying({ reveal = true }: { reveal?: boolean }) {
  return <div className="nk-player">
    <div className="nk-artwork" aria-hidden="true" />
    <div className="nk-player-body">
      <div className="nk-track">
        <div>
          {reveal ? <FluidText as="p" mode="character" trigger="mount" delayMs={90} className="nk-title">Midnight Drive</FluidText>
            : <p className="nk-title">Midnight Drive</p>}
          <p className="nk-muted">The Notchakos</p>
        </div>
        <span className="nk-bars" aria-hidden="true">{[0, 1, 2, 3].map(bar => <i key={bar} />)}</span>
      </div>
      <div className="nk-progress" aria-hidden="true"><span>1:23</span><i><b /></i><span>-2:11</span></div>
      <div className="nk-controls" aria-hidden="true">
        <Icon><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></Icon>
        <Icon filled><path d="M11 6v12L3 12zM21 6v12l-8-6z" /></Icon>
        <Icon filled size={18}><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></Icon>
        <Icon filled><path d="M13 6v12l8-6zM3 6v12l8-6z" /></Icon>
        <Icon><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" /></Icon>
      </div>
    </div>
  </div>;
}

function Shelf() {
  return <div className="nk-shelf">
    <ul aria-label="Sample shelf items">
      {SHELF.map((item, index) => <li key={item.name} style={{ "--nk-i": index } as CSSProperties}>
        <span className="nk-file" style={{ background: item.fill }} aria-hidden="true" />{item.name}
      </li>)}
    </ul>
    <div className="nk-airdrop" aria-label="AirDrop target (not active in this demonstration)" role="img">
      <Icon size={24}><circle cx="12" cy="11" r="1.6" /><path d="M8.5 14.5a5 5 0 1 1 7 0M6 17a8.5 8.5 0 1 1 12 0" /></Icon>
      AirDrop
    </div>
  </div>;
}

function Customize({ done }: { done: () => void }) {
  return <div className="nk-custom">
    <div className="nk-widgets">
      <div className="nk-widget nk-widget-clock"><i aria-hidden="true">−</i><Clock /></div>
      <div className="nk-widget nk-widget-music"><i aria-hidden="true">−</i><NowPlaying reveal={false} /></div>
      <div className="nk-widget nk-widget-apps" aria-label="App shortcuts" role="img"><i aria-hidden="true">−</i>
        {["#0a84ff", "#30d158", "#ff9f0a", "#8e8e93"].map(color => <span key={color} style={{ background: color }} />)}
      </div>
    </div>
    <div className="nk-custom-bar">
      <span className="nk-pill">Default ◇</span>
      <span className="nk-pill">+ Add Widget</span>
      <span className="nk-muted">Drag to move</span>
      <button type="button" className="nk-done" onClick={done}>Done</button>
    </div>
  </div>;
}

export default function NotchakoDemo() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<NotchPage>("home");
  const [scale, setScale] = useState(1);
  const frame = useRef<HTMLDivElement>(null);
  const notch = useRef<HTMLDivElement>(null);
  const squash = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);
  const keyboard = useRef(false);
  const statusId = useId();

  // Fit the fixed desktop canvas to the column without reflowing the notch.
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1.35, entry.contentRect.width / 760)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const wobble = useCallback((opening: boolean) => {
    const target = squash.current;
    if (!target?.animate || reducedMotion()) return;
    const values = opening ? SQUASH.open : SQUASH.close;
    target.animate(values.map((value, index) => ({ transform: `scale(${2 - value}, ${value})`, offset: SQUASH.offsets[index] })),
      { duration: SQUASH.durationMs, easing: "ease-out" });
  }, []);
  const expand = useCallback(() => {
    clearTimeout(closeTimer.current);
    setOpen(current => { if (!current) wobble(true); return true; });
  }, [wobble]);
  const collapse = useCallback((delay = 0) => {
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(current => { if (current) wobble(false); return false; });
      setPage("home");
    }, delay);
  }, [wobble]);
  const go = (next: NotchPage) => { if (next !== page) { setPage(next); wobble(true); } };

  // Keyboard users land on the first page button, then return to the notch on close.
  useEffect(() => {
    if (!keyboard.current) return;
    notch.current?.querySelector<HTMLElement>(open ? ".nk-strip button" : ".nk-trigger")?.focus({ preventScroll: true });
    if (!open) keyboard.current = false;
  }, [open]);

  // Touch and click: tapping elsewhere or pressing Escape closes the notch.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!notch.current?.contains(event.target as Node)) { keyboard.current = false; collapse(); } };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { keyboard.current = notch.current?.contains(document.activeElement) ?? false; collapse(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, collapse]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const size = open ? NOTCH_SIZES[page] : NOTCH_SIZES.closed;
  const motion = open ? OPEN : CLOSE;
  const style = {
    "--nk-width": `${size.width}px`, "--nk-height": `${size.height}px`, "--nk-radius": `${size.radius}px`,
    "--nk-ear": `${size.ear}px`, "--nk-ease": motion.easing, "--nk-duration": `${motion.durationMs}ms`,
  } as CSSProperties;
  const label = PAGES.find(item => item.id === page)!.label;
  return (
    <div className="notchako-demo" ref={frame} role="group" aria-label="Interactive Notchako demonstration"
      aria-describedby={statusId} style={{ "--nk-scale": scale } as CSSProperties}>
      <div className="nk-menubar" aria-hidden="true"><span><b>Finder</b> File Edit View</span><span>Wi‑Fi</span></div>
      <div className="nk-canvas">
        <div className="nk-notch" ref={notch} data-open={open} data-page={page} style={style}
          onPointerEnter={event => { if (event.pointerType === "mouse") expand(); }}
          onPointerLeave={event => { if (event.pointerType === "mouse") collapse(CLOSE_DELAY_MS); }}
          onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) { keyboard.current = false; collapse(); } }}>
          <svg className="nk-ear nk-ear-left" viewBox="0 0 14 14" aria-hidden="true"><path d="M0 0H14V14Q14 0 0 0Z" /></svg>
          <svg className="nk-ear nk-ear-right" viewBox="0 0 14 14" aria-hidden="true"><path d="M14 0H0V14Q0 0 14 0Z" /></svg>
          <div className="nk-squash" ref={squash}>
            {!open && <button type="button" className="nk-trigger" onClick={event => { keyboard.current = event.detail === 0; expand(); }} aria-expanded="false"
              aria-label="Open the Notchako notch demonstration" />}
            {open && <div className="nk-content" style={{ width: size.width, height: size.height, marginLeft: -size.width / 2 }}>
              <div className="nk-strip">
                <div role="toolbar" aria-label="Notch pages">
                  {PAGES.map(item => <button key={item.id} type="button" aria-label={item.label} title={item.label}
                    aria-pressed={item.id === page} onClick={() => go(item.id)}>
                    <Icon filled={item.id === page}>{item.icon}</Icon>
                  </button>)}
                </div>
                <div className="nk-battery">
                  <FluidNumber value={71} suffix="%" trigger="mount" aria-label="Sample battery level 71%" />
                  <svg width="22" height="11" viewBox="0 0 22 11" fill="none" aria-hidden="true">
                    <rect x=".5" y=".5" width="18" height="10" rx="3" stroke="currentColor" strokeOpacity=".5" />
                    <rect x="2" y="2" width="11.5" height="7" rx="1.6" fill="currentColor" />
                    <path d="M20 3.5v4" stroke="currentColor" strokeOpacity=".5" strokeLinecap="round" />
                  </svg>
                  <button type="button" className="nk-close" onClick={event => { keyboard.current = event.detail === 0; collapse(); }} aria-label="Close the notch">
                    <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>
                  </button>
                </div>
              </div>
              <div className="nk-page" key={page}>
                {page === "home" && <div className="nk-home"><Clock /><NowPlaying /></div>}
                {page === "shelf" && <Shelf />}
                {page === "custom" && <Customize done={() => go("home")} />}
              </div>
            </div>}
          </div>
        </div>
        <p className="nk-hint" aria-hidden={open}>{open ? "" : "↑ Hover or tap the notch"}</p>
        <p className="nk-label">Demonstration · sample data · no permissions requested</p>
      </div>
      <p id={statusId} className="sr-only" role="status" aria-live="polite">
        {open ? `Notch expanded: ${label}.` : "Notch collapsed. Activate the notch to expand it."}
      </p>
    </div>
  );
}
