import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { Contact } from "./Editorial";
const descriptions: Record<string, string> = {
  "/": "Personal portfolio of Evert Matthew Matias, a Full Stack Software Engineer focused on web development, reliable backend systems, and API integration.",
  "/about":
    "Meet Evert Matthew Matias, a Full Stack Software Engineer and Computer Science student based in the Philippines.",
  "/skills":
    "Frontend, backend, mobile, and infrastructure capabilities of Evert Matthew Matias.",
  "/stack":
    "The languages, frameworks, databases, and tools behind Evert Matthew Matias’s software projects.",
  "/projects":
    "Explore Redrum, MDT Mobile Integration, GLTCH, and Website Scraper by Evert Matthew Matias.",
};
export default function Root() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);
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
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Contact />
      <Footer />
    </div>
  );
}
