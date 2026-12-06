import { PROJECTS_DATA } from "../components/data/projectsData.ts";

export const SITE_ORIGIN = "https://fnsh.dev";
export const OWNER_NAME = "Evert Matthew Matias";
export const HOME_TITLE = `${OWNER_NAME} — Full Stack Software Engineer`;
export const HOME_DESCRIPTION = "I'm Evert Matthew Matias, a full-stack software engineer based in Makati, Philippines. I build modern web applications, native iOS apps, and reliable backend systems.";

// Shared by the static build and client navigation so crawlers and visitors agree.
export const SEO_PAGES = [
  { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION },
  { path: "/about", title: `About — ${OWNER_NAME}`, description: "Meet Evert Matthew Matias, a Full Stack Software Engineer and Computer Science student based in the Philippines." },
  { path: "/skills", title: `Technical Capabilities — ${OWNER_NAME}`, description: "Frontend, backend, native iOS, and infrastructure capabilities of Evert Matthew Matias." },
  { path: "/stack", title: `Technology Stack — ${OWNER_NAME}`, description: "The languages, frameworks, databases, and tools behind Evert Matthew Matias’s software projects." },
  { path: "/projects", title: `Projects — ${OWNER_NAME}`, description: "Explore Notako, MDT Mobile Integration, GLTCH, Redrum, and Huling Piraso by Evert Matthew Matias." },
  ...PROJECTS_DATA.map(project => ({
    path: `/projects/${project.id}`,
    title: `${project.title}${project.id === "notako" ? " — Smart Action Tracker" : project.id === "huling-piraso" ? " — Privacy-Preserving Computing" : ""} | ${OWNER_NAME}`,
    description: project.summary,
  })),
];

export function getPageSeo(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const page = SEO_PAGES.find(page => page.path === path);
  return {
    ...(page ?? { path, title: `Page not found — ${OWNER_NAME}`, description: "This portfolio page could not be found. Explore the projects and technical capabilities of Evert Matthew Matias." }),
    canonical: `${SITE_ORIGIN}${path}`,
    indexable: Boolean(page),
  };
}

export function getProjectStructuredData(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const project = PROJECTS_DATA.find(project => `/projects/${project.id}` === path);
  if (!project) return null;
  return {
    "@context": "https://schema.org",
    "@type": project.appStoreUrl ? "SoftwareApplication" : "SoftwareSourceCode",
    name: project.title,
    description: project.summary,
    url: `${SITE_ORIGIN}${path}`,
    ...(project.repoUrl && project.id !== "redrum" ? { codeRepository: project.repoUrl } : {}),
    ...(project.appStoreUrl ? { installUrl: project.appStoreUrl, operatingSystem: "iOS", applicationCategory: "ProductivityApplication" } : {}),
    ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
  };
}
