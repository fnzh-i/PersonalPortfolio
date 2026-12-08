import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";
import UndocumentedFeatures from "../features/undocumented/UndocumentedFeatures";
import Navbar from "./Navbar";
import BitCompanion from "./mascot/BitCompanion";
import Footer from "./Footer";
import ReactiveDotGrid from "./effects/ReactiveDotGrid";
import { Contact } from "./Editorial";
import ScrollNavigationRail from "./navigation/ScrollNavigationRail";
import { getPageSeo, getProjectStructuredData } from "../config/seo";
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
    const seo = getPageSeo(pathname);
    document.title = seo.title;
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]'])
      document.querySelector(selector)?.setAttribute("content", seo.image);
    for (const selector of ['meta[property="og:image:alt"]', 'meta[name="twitter:image:alt"]'])
      document.querySelector(selector)?.setAttribute("content", seo.imageAlt);
    document.querySelector('meta[property="og:image:width"]')?.setAttribute("content", String(seo.imageWidth));
    document.querySelector('meta[property="og:image:height"]')?.setAttribute("content", String(seo.imageHeight));
    const project = getProjectStructuredData(pathname);
    let projectScript = document.querySelector<HTMLScriptElement>("#project-structured-data");
    if (project) {
      if (!projectScript) {
        projectScript = document.createElement("script");
        projectScript.id = "project-structured-data";
        projectScript.type = "application/ld+json";
        document.head.append(projectScript);
      }
      projectScript.textContent = JSON.stringify(project).replaceAll("<", "\\u003c");
    } else projectScript?.remove();
    const description = seo.description;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    // Preserve the preview build's noindex policy during client navigation.
    if (robots?.dataset.deployment !== "preview") {
      if (!robots) {
        robots = document.createElement("meta");
        robots.name = "robots";
        document.head.append(robots);
      }
      robots.content = seo.indexable ? "index, follow" : "noindex, follow";
    }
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
        seo.canonical,
      );
    document
      .querySelector('meta[property="og:url"]')
      ?.setAttribute("content", seo.canonical);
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
      <UndocumentedFeatures />
      <BitCompanion />
      <Contact />
      <Footer />
      <ScrollNavigationRail key={pathname} enabled={pathname === "/"} />
    </div>
  );
}
