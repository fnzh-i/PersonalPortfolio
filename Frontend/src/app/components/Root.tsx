import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ReactiveDotGrid from "./effects/ReactiveDotGrid";
import { Contact } from "./Editorial";
import ScrollNavigationRail from "./navigation/ScrollNavigationRail";
const descriptions: Record<string, string> = {
  "/": "Personal portfolio of Evert Matthew Matias, a Full Stack Software Engineer focused on web development, reliable backend systems, and API integration.",
  "/about":
    "Meet Evert Matthew Matias, a Full Stack Software Engineer and Computer Science student based in the Philippines.",
  "/skills":
    "Frontend, backend, mobile, and infrastructure capabilities of Evert Matthew Matias.",
  "/stack":
    "The languages, frameworks, databases, and tools behind Evert Matthew Matias’s software projects.",
  "/projects":
    "Explore Notako, MDT Mobile Integration, GLTCH, Redrum, and Huling Piraso by Evert Matthew Matias.",
};
export default function Root() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef(pathname);
  useEffect(() => {
    if (!hash) {
      if (navigationType === "POP" || previous.current !== pathname) return;
      const frame = requestAnimationFrame(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      return () => cancelAnimationFrame(frame);
    }
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    let frame = 0;
    const scroll = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      frame = requestAnimationFrame(() =>
        target.scrollIntoView({
          block: "start",
          behavior:
            navigationType === "POP" ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
        }),
      );
      return true;
    };
    const observer = new MutationObserver(() => {
      if (scroll()) observer.disconnect();
    });
    if (!scroll())
      observer.observe(document.getElementById("main-content")!, {
        childList: true,
        subtree: true,
      });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname, hash, key, navigationType]);
  useEffect(() => {
    const name = pathname.split("/").filter(Boolean).at(-1);
    const prefix = name
      ? `${name.replaceAll(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — `
      : "";
    document.title = `${prefix}Evert Matthew Matias - Full Stack Software Engineer`;
    const description =
      descriptions[pathname] ??
      "Project notes from the software engineering portfolio of Evert Matthew Matias.";
    for (const selector of [
      'meta[name="description"]',
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ])
      document.querySelector(selector)?.setAttribute("content", description);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", document.title);
    document
      .querySelector('meta[name="twitter:title"]')
      ?.setAttribute("content", document.title);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute(
        "href",
        `https://fnsh.dev${pathname === "/" ? "/" : pathname}`,
      );
    document
      .querySelector('meta[property="og:url"]')
      ?.setAttribute("content", `https://fnsh.dev${pathname}`);
    if (previous.current !== pathname) {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.querySelector<HTMLElement>("#main-content")?.focus();
      previous.current = pathname;
    }
  }, [pathname]);
  return (
    <div id="top">
      <ReactiveDotGrid />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Contact />
      <Footer />
      <ScrollNavigationRail key={pathname} enabled={pathname === "/"} />
    </div>
  );
}
