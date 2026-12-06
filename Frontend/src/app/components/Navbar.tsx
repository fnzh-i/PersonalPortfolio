import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import SoundToggle from "./audio/SoundToggle";
import ThemeToggle from "./ThemeToggle";
import { navigation } from "./data/navigation";
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => setOpen(false);
    document.addEventListener("keydown", escape);
    desktop.addEventListener("change", close);
    return () => {
      document.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", close);
    };
  }, [open]);
  const close = () => setOpen(false);
  const links = navigation.map(([label, url], index) => (
    <NavLink key={url} to={url} onClick={close}>
      <span className="nav-number">0{index + 1} / </span>
      {label}
    </NavLink>
  ));
  return (
    <header className="site-header">
      <div className="nav-bar container">
        <Link
          className="wordmark"
          to="/"
          aria-label="FN.SH home"
          onClick={close}
        >
          FN.SH<span className="brand-dot">®</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links}
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          <SoundToggle />
          <Link className="nav-contact" to="#contact" onClick={close}>
            Let’s talk <span aria-hidden="true">↗</span>
          </Link>
          <button
            ref={toggle}
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? "Close −" : "Menu +"}
          </button>
        </div>
      </div>
      <nav
        ref={panel}
        id="mobile-navigation"
        key={pathname}
        className="mobile-nav container"
        aria-label="Mobile navigation"
        hidden={!open}
        onBlur={(e) => {
          if (
            !e.currentTarget.contains(e.relatedTarget) &&
            e.relatedTarget !== toggle.current
          )
            close();
        }}
      >
        {links}
        <Link to="#contact" onClick={close}>
          Let’s talk ↗
        </Link>
      </nav>
    </header>
  );
}
